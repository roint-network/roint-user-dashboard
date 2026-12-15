// The parts of roint-contracts/contracts/NodeRegistry.sol the network server uses.
export const NODE_REGISTRY_ABI = [
  {
    type: "function",
    name: "registerNode",
    stateMutability: "nonpayable",
    inputs: [
      { name: "nodeId", type: "bytes8" },
      { name: "qx", type: "bytes32" },
      { name: "qy", type: "bytes32" },
      { name: "challenge", type: "bytes32" },
      { name: "r", type: "bytes32" },
      { name: "s", type: "bytes32" },
      { name: "owner", type: "address" },
      { name: "ownerSignature", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "transferNode",
    stateMutability: "nonpayable",
    inputs: [
      { name: "nodeId", type: "bytes8" },
      { name: "to", type: "address" },
      { name: "ownerSignature", type: "bytes" },
      { name: "recipientSignature", type: "bytes" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "getNode",
    stateMutability: "view",
    inputs: [{ name: "nodeId", type: "bytes8" }],
    outputs: [
      {
        type: "tuple",
        components: [
          { name: "qx", type: "bytes32" },
          { name: "qy", type: "bytes32" },
          { name: "owner", type: "address" },
          { name: "registeredAt", type: "uint64" },
          { name: "transferNonce", type: "uint64" },
          { name: "revoked", type: "bool" },
        ],
      },
    ],
  },
] as const;
