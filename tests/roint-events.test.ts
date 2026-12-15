import assert from "node:assert/strict";
import test from "node:test";
import { encodeAbiParameters, encodeEventTopics, pad } from "viem";
import { decodeRointEvent, ROINT_EVENTS_ABI, ROINT_EVENT_TOPICS } from "../app/lib/roint-events.ts";

const base = { transactionHash: pad("0xff"), blockNumber: "0x10" };
const owner = "0x1111111111111111111111111111111111111111";

test("decodes NodeRegistered with the node ID and owner", () => {
  const topics = encodeEventTopics({ abi: ROINT_EVENTS_ABI, eventName: "NodeRegistered", args: { nodeId: "0x302babc01a8f7d64", owner } }) as string[];
  const data = encodeAbiParameters([{ type: "bytes32" }, { type: "bytes32" }, { type: "bytes32" }], [pad("0x01"), pad("0x02"), pad("0x03")]);
  const event = decodeRointEvent({ ...base, topics, data });
  assert.equal(event?.type, "node_registered");
  assert.equal(event?.subject, "302babc01a8f7d64");
  assert.equal(event?.actor?.toLowerCase(), owner);
  assert.equal(event?.blockNumber, 16);
});

test("decodes Claimed and RootPublished amounts in tROINT", () => {
  const claimed = decodeRointEvent({
    ...base,
    topics: encodeEventTopics({ abi: ROINT_EVENTS_ABI, eventName: "Claimed", args: { account: owner, epoch: BigInt(3) } }) as string[],
    data: encodeAbiParameters([{ type: "uint256" }, { type: "uint256" }], [BigInt("1230000000000000000"), BigInt("2000000000000000000")]),
  });
  assert.equal(claimed?.type, "claimed");
  assert.equal(claimed?.detail, "Claimed 1.23 tROINT");
  const root = decodeRointEvent({
    ...base,
    topics: encodeEventTopics({ abi: ROINT_EVENTS_ABI, eventName: "RootPublished", args: { number: BigInt(1) } }) as string[],
    data: encodeAbiParameters([{ type: "bytes32" }, { type: "uint256" }, { type: "bytes32" }, { type: "uint64" }], [pad("0xab"), BigInt(5) * BigInt(10) ** BigInt(18), pad("0xcd"), BigInt(1_800_000_000)]),
  });
  assert.equal(root?.subject, "1");
  assert.match(root?.detail ?? "", /^Reward root for 5 tROINT/);
});

test("ignores logs from other contracts and malformed logs", () => {
  assert.equal(decodeRointEvent({ ...base, topics: [pad("0x1234")], data: "0x" }), null);
  assert.equal(decodeRointEvent({ ...base, blockNumber: "nope", topics: [ROINT_EVENT_TOPICS[0]!], data: "0x" }), null);
  assert.equal(ROINT_EVENT_TOPICS.length, 5);
});
