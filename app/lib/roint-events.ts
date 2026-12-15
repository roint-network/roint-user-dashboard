// Decodes ROInt contract events (NodeRegistry and RewardDistributor) from raw eth_getLogs results.
import { decodeEventLog, parseAbi, toEventSelector, type Hex } from "viem";

export type RointLog = {
  address?: string;
  topics: string[];
  data: string;
  transactionHash: string;
  blockNumber: string;
};

export type RointEvent = {
  type: "node_registered" | "node_transferred" | "node_revoked" | "root_published" | "claimed";
  /** The node ID (16 hex) or reward epoch number this event is about. */
  subject: string;
  /** The wallet involved: owner, recipient, or claimer. */
  actor: string | null;
  detail: string;
  transactionHash: string;
  blockNumber: number;
};

export const ROINT_EVENTS_ABI = parseAbi([
  "event NodeRegistered(bytes8 indexed nodeId, address indexed owner, bytes32 qx, bytes32 qy, bytes32 challenge)",
  "event NodeTransferred(bytes8 indexed nodeId, address indexed from, address indexed to, uint64 nonce)",
  "event NodeRevoked(bytes8 indexed nodeId, bool revoked)",
  "event RootPublished(uint64 indexed number, bytes32 root, uint256 total, bytes32 dataHash, uint64 activatesAt)",
  "event Claimed(address indexed account, uint64 indexed epoch, uint256 amount, uint256 cumulative)",
]);

/** Topic hashes to ask eth_getLogs for. */
export const ROINT_EVENT_TOPICS = ROINT_EVENTS_ABI.map((event) => toEventSelector(event));

function tokens(wei: bigint): string {
  const whole = wei / BigInt(10) ** BigInt(18);
  const fraction = (wei % BigInt(10) ** BigInt(18)).toString().padStart(18, "0").slice(0, 4).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole.toString();
}

export function decodeRointEvent(log: RointLog): RointEvent | null {
  const blockNumber = Number.parseInt(log.blockNumber, 16);
  if (!Number.isSafeInteger(blockNumber)) return null;
  let decoded;
  try {
    decoded = decodeEventLog({ abi: ROINT_EVENTS_ABI, topics: log.topics as [Hex, ...Hex[]], data: log.data as Hex });
  } catch {
    return null;
  }
  const base = { transactionHash: log.transactionHash, blockNumber };
  switch (decoded.eventName) {
    case "NodeRegistered":
      return { ...base, type: "node_registered", subject: decoded.args.nodeId.slice(2), actor: decoded.args.owner, detail: "Node registered with its chip key" };
    case "NodeTransferred":
      return { ...base, type: "node_transferred", subject: decoded.args.nodeId.slice(2), actor: decoded.args.to, detail: `Transferred from ${decoded.args.from} (nonce ${decoded.args.nonce})` };
    case "NodeRevoked":
      return { ...base, type: "node_revoked", subject: decoded.args.nodeId.slice(2), actor: null, detail: decoded.args.revoked ? "Flagged as revoked" : "Revocation lifted" };
    case "RootPublished":
      return { ...base, type: "root_published", subject: decoded.args.number.toString(), actor: null, detail: `Reward root for ${tokens(decoded.args.total)} tROINT, claimable from ${new Date(Number(decoded.args.activatesAt) * 1000).toISOString()}` };
    case "Claimed":
      return { ...base, type: "claimed", subject: decoded.args.epoch.toString(), actor: decoded.args.account, detail: `Claimed ${tokens(decoded.args.amount)} tROINT` };
    default:
      return null;
  }
}
