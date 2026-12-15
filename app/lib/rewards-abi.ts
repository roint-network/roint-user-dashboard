// The parts of roint-contracts' ROIntToken and RewardDistributor the network uses.
import { parseAbi } from "viem";

export const REWARD_DISTRIBUTOR_ABI = parseAbi([
  "struct Epoch { uint64 number; uint64 activatesAt; bytes32 root; uint256 total; bytes32 dataHash; }",
  "function activeEpoch() view returns (Epoch)",
  "function pendingEpoch() view returns (Epoch)",
  "function maxIncrease() view returns (uint256)",
  "function delay() view returns (uint64)",
  "function paused() view returns (bool)",
  "function claimed(address account) view returns (uint256)",
  "function totalClaimed() view returns (uint256)",
  "function publish(uint64 number, bytes32 root, uint256 total, bytes32 dataHash)",
  "function claim(address account, uint256 cumulative, bytes32[] proof) returns (uint256)",
  "event Claimed(address indexed account, uint64 indexed epoch, uint256 amount, uint256 cumulative)",
]);

export const ROINT_TOKEN_ABI = parseAbi([
  "function balanceOf(address account) view returns (uint256)",
  "function totalSupply() view returns (uint256)",
  "function cap() view returns (uint256)",
]);
