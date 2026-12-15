// Shared by the browser (wallet signs it) and the server (verifies it); must stay byte-identical.

/** The exact text a wallet signs to claim a node. */
export function ownershipMessage(nodeId: string, challenge: string): string {
  return `ROInt.network node ownership\nNode: ${nodeId}\nChallenge: ${challenge}`;
}

/** The exact text a node owner signs to label one smell event. */
export function labelMessage(eventId: string, label: string): string {
  return `ROInt.network smell label\nEvent: ${eventId}\nLabel: ${label}`;
}

// Node transfers: the same texts NodeRegistry.sol builds on-chain, so one pair of signatures
// moves the node both in the network database and on-chain.
function transferBody(nodeId: string, from: string, to: string, nonce: number): string {
  return `Node: ${nodeId}\nFrom: ${from.toLowerCase()}\nTo: ${to.toLowerCase()}\nNonce: ${nonce}`;
}

/** Signed by the current owner to offer the node to `to`. */
export function transferMessage(nodeId: string, from: string, to: string, nonce: number): string {
  return `ROInt.network node transfer\n${transferBody(nodeId, from, to, nonce)}`;
}

/** Signed by the recipient to accept it. */
export function acceptanceMessage(nodeId: string, from: string, to: string, nonce: number): string {
  return `ROInt.network node transfer acceptance\n${transferBody(nodeId, from, to, nonce)}`;
}

/** Signed by the current owner to withdraw an open offer. */
export function transferCancelMessage(nodeId: string, nonce: number): string {
  return `ROInt.network node transfer cancel\nNode: ${nodeId}\nNonce: ${nonce}`;
}
