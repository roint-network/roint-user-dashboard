import { activeChain } from "@/app/lib/settings";
import { getSettings } from "@/app/lib/settings-server";
import { decodeRointEvent, ROINT_EVENT_TOPICS, type RointEvent, type RointLog } from "@/app/lib/roint-events";

type RpcResponse<T> = {
  result?: T;
  error?: { code: number; message: string };
};

const EVM_ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/;

async function rpc<T>(rpcUrl: string, method: string, params: unknown[] = []): Promise<T> {
  const response = await fetch(
    rpcUrl,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    },
  );

  if (!response.ok) {
    throw new Error(`RPC request failed with HTTP ${response.status}.`);
  }

  const result = (await response.json()) as RpcResponse<T>;
  if (result.error) {
    throw new Error(`RPC ${method} failed: ${result.error.message}`);
  }
  if (result.result === undefined) {
    throw new Error(`RPC ${method} returned no result.`);
  }
  return result.result;
}

export async function GET(request: Request) {
  const network = new URL(request.url).searchParams.get("network");
  if (network !== "agung") {
    return Response.json(
      { error: "Request the supported network using ?network=agung." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const base = activeChain(await getSettings());
  // PEAQ_AGUNG_RPC_URL overrides the testnet RPC only; never mutate the cached settings.
  const chain = { ...base, rpcUrl: (base.chainId === 9990 && process.env.PEAQ_AGUNG_RPC_URL) || base.rpcUrl };
  try {
    const [chainIdHex, block] = await Promise.all([
      rpc<string>(chain.rpcUrl, "eth_chainId"),
      rpc<{
        number: string;
        timestamp: string;
        transactions: string[];
      } | null>(chain.rpcUrl, "eth_getBlockByNumber", ["latest", false]),
    ]);

    if (Number.parseInt(chainIdHex, 16) !== chain.chainId) {
      throw new Error(`Configured RPC is not ${chain.name}.`);
    }
    if (
      !block ||
      typeof block.number !== "string" ||
      typeof block.timestamp !== "string" ||
      !Array.isArray(block.transactions) ||
      block.transactions.some(
        (hash) => typeof hash !== "string" || !/^0x[a-fA-F0-9]{64}$/.test(hash),
      )
    ) {
      throw new Error("Peaq Agung returned an invalid latest block.");
    }

    const blockNumber = Number.parseInt(block.number, 16);
    const blockTimestamp = Number.parseInt(block.timestamp, 16);
    if (!Number.isSafeInteger(blockNumber) || blockNumber < 0) {
      throw new Error("Peaq Agung returned an invalid block number.");
    }
    if (!Number.isSafeInteger(blockTimestamp) || blockTimestamp <= 0) {
      throw new Error("Peaq Agung returned an invalid block timestamp.");
    }

    // Recent events from the deployed ROInt contracts (registry and reward distributor).
    const addresses = [chain.registryAddress, chain.distributorAddress].filter((address): address is string => Boolean(address && EVM_ADDRESS_PATTERN.test(address)));
    let contractStatus: "not_configured" | "available" | "unavailable" = addresses.length ? "available" : "not_configured";
    let contractError: string | null = null;
    let rointEvents: RointEvent[] = [];
    if (addresses.length) {
      try {
        const fromBlock = Math.max(0, blockNumber - 9999);
        const logs = await rpc<RointLog[]>(chain.rpcUrl, "eth_getLogs", [
          { address: addresses, fromBlock: `0x${fromBlock.toString(16)}`, toBlock: block.number, topics: [ROINT_EVENT_TOPICS] },
        ]);
        rointEvents = logs.map(decodeRointEvent).filter((event): event is RointEvent => event !== null).reverse();
      } catch (error) {
        contractStatus = "unavailable";
        contractError = "ROInt contract activity could not be read.";
        console.error("Could not read ROInt contract activity.", error);
      }
    }

    return Response.json(
      {
        network: chain.name,
        chainId: chain.chainId,
        explorerBase: chain.explorerUrl,
        blockNumber,
        blockTimestamp,
        transactionCount: block.transactions.length,
        transactionHashes: block.transactions.slice(0, 10),
        explorerUrl: `${chain.explorerUrl}/block/${blockNumber}`,
        contracts: { registry: chain.registryAddress, token: chain.tokenAddress, distributor: chain.distributorAddress },
        contractStatus,
        contractError,
        rointEvents,
        checkedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read live Peaq Agung network data.", error);
    return Response.json(
      { error: `Unable to read ${chain.name} right now.` },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
