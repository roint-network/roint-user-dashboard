// Node names and avatars. Shared by the browser and the server, and unit-tested.
//
// Every node has a readable name: either one its owner chose (unique across the network)
// or an automatic one derived from its node ID, like "amber-fox-3f2a". Automatic names
// always end in "-" plus four hex digits, a suffix chosen names can't use, so the two never collide.

const ADJECTIVES = ["amber", "citrus", "cedar", "misty", "smoky", "minty", "sunny", "rainy", "velvet", "copper", "silver", "golden", "crisp", "spicy", "floral", "earthy"] as const;
const NOUNS = ["fox", "owl", "lynx", "wren", "otter", "heron", "moth", "finch", "hare", "crane", "bee", "seal", "ibis", "koi", "yak", "elk"] as const;

export const NAME_MIN = 3;
export const NAME_MAX = 24;

const RESERVED = new Set(["admin", "administrator", "roint", "roint-network", "official", "root", "system", "support", "team", "network", "explorer", "null", "undefined", "node", "moderator", "operator"]);

/** The automatic name for a node, stable for its ID. */
export function defaultNodeName(nodeId: string): string {
  const a = parseInt(nodeId.slice(0, 2), 16) || 0;
  const b = parseInt(nodeId.slice(2, 4), 16) || 0;
  return `${ADJECTIVES[a % ADJECTIVES.length]}-${NOUNS[b % NOUNS.length]}-${nodeId.slice(-4)}`;
}

/** Lowercases and trims what someone typed, turning spaces and underscores into hyphens. */
export function normalizeNodeName(input: string): string {
  return typingNodeName(input.trim());
}

/**
 * The same, applied on every keystroke: no trimming, so typing "garage air" passes through
 * "garage-" on its way to "garage-air" instead of losing the space.
 */
export function typingNodeName(input: string): string {
  return input.replace(/^\s+/, "").toLowerCase().replace(/[\s_]+/g, "-");
}

/**
 * Why a chosen name isn't allowed, or null if it is. The standard: 3–24 characters,
 * lowercase letters, digits, and single hyphens; starts with a letter; doesn't end with a hyphen.
 */
export function nodeNameProblem(name: string): string | null {
  if (name.length < NAME_MIN || name.length > NAME_MAX) return `Use ${NAME_MIN}–${NAME_MAX} characters.`;
  if (!/^[a-z0-9-]+$/.test(name)) return "Use lowercase letters, numbers, and hyphens only.";
  if (!/^[a-z]/.test(name)) return "Start with a letter.";
  if (name.endsWith("-")) return "Don't end with a hyphen.";
  if (name.includes("--")) return "Use single hyphens.";
  if (/-[0-9a-f]{4}$/.test(name)) return "Names ending in a hyphen and four hex characters are reserved for automatic names.";
  if (RESERVED.has(name) || name.startsWith("roint-")) return "That name is reserved.";
  return null;
}

/** A few available-looking ideas based on the node's place, for the name picker. */
export function suggestNodeNames(nodeId: string, city: string | null): string[] {
  const place = normalizeNodeName(city ?? "").replace(/[^a-z0-9-]/g, "").slice(0, 12) || "home";
  const a = parseInt(nodeId.slice(4, 6), 16) || 0;
  const b = parseInt(nodeId.slice(6, 8), 16) || 0;
  return [
    `${place}-${NOUNS[b % NOUNS.length]}`,
    `${ADJECTIVES[a % ADJECTIVES.length]}-${place}`,
    `${place}-kitchen`,
    `${place}-balcony`,
  ].filter((name) => nodeNameProblem(name) === null);
}

export type NodeAvatarId = (typeof NODE_AVATARS)[number]["id"];

/** The standard avatar set: a glyph on a two-tone gradient. Paths use a 24×24 box. */
export const NODE_AVATARS = [
  { id: "nose", label: "Nose", from: "#2EF2C1", to: "#0E9E78", path: "M12 3c-1 4-4 6-4 10a4 4 0 0 0 8 0M9 17c-2 0-3 1-3 2.5S7.5 21 9 20M15 17c2 0 3 1 3 2.5S16.5 21 15 20" },
  { id: "leaf", label: "Leaf", from: "#7BE36B", to: "#2E9E4F", path: "M5 19c0-8 5-14 15-14 0 10-6 15-14 15M5 19l8-8" },
  { id: "flame", label: "Flame", from: "#FFB25C", to: "#F0563C", path: "M12 3c3 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-6 0 2 1 3 2 3 0-3 0-5 1-8z" },
  { id: "drop", label: "Drop", from: "#6BC8FF", to: "#2F6FE0", path: "M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z" },
  { id: "wind", label: "Wind", from: "#9BE7F2", to: "#3A9CB8", path: "M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h8" },
  { id: "flask", label: "Lab", from: "#B79CFF", to: "#6D5BFF", path: "M9 3h6M10 3v6L5 18a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M7.5 14h9" },
  { id: "home", label: "Home", from: "#FFD36B", to: "#E08A1E", path: "M4 11 12 4l8 7v9H4zM10 20v-5h4v5" },
  { id: "kitchen", label: "Kitchen", from: "#FF9EC4", to: "#D9467A", path: "M5 10h14v4a7 7 0 0 1-14 0zM9 6c0-1 1-1 1-2M13 6c0-1 1-1 1-2M3 10h2M19 10h2" },
  { id: "tree", label: "Park", from: "#5EE0A0", to: "#1F7A55", path: "M12 3 6 11h3l-4 6h14l-4-6h3zM12 17v4" },
  { id: "city", label: "City", from: "#A4B4CC", to: "#4E5D78", path: "M4 21V9l5-3v15M9 21V4l6 3v14M15 21v-9l5 2v7M3 21h18" },
  { id: "factory", label: "Industry", from: "#C9A27A", to: "#7A5233", path: "M3 21V11l5 3v-3l5 3v-3l5 3V5h3v16zM7 18h2M12 18h2" },
  { id: "mountain", label: "Outdoors", from: "#8FD0FF", to: "#5B6CD9", path: "M3 19 9 9l4 6 3-4 5 8zM15 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0" },
] as const;

const AVATAR_IDS = new Set<string>(NODE_AVATARS.map((avatar) => avatar.id));

export function isNodeAvatar(value: unknown): value is NodeAvatarId {
  return typeof value === "string" && AVATAR_IDS.has(value);
}

/** The automatic avatar for a node, stable for its ID. */
export function defaultNodeAvatar(nodeId: string): NodeAvatarId {
  return NODE_AVATARS[(parseInt(nodeId.slice(-2), 16) || 0) % NODE_AVATARS.length]!.id;
}

/** What to show for a node: its chosen name and avatar (or the automatic ones), and whether it is verified. */
export function nodeIdentity(node: { id: string; name?: string | null; avatar?: string | null; verifiedAt?: Date | string | null }) {
  return {
    name: node.name || defaultNodeName(node.id),
    custom: Boolean(node.name),
    avatar: isNodeAvatar(node.avatar) ? node.avatar : defaultNodeAvatar(node.id),
    verified: Boolean(node.verifiedAt),
  };
}

/** The exact text a node's owner signs to set its name and avatar (byte-identical on both sides). */
export function nodeIdentityMessage(nodeId: string, name: string | null, avatar: string, issuedAt: string): string {
  return `ROInt.network node identity\nNode: ${nodeId}\nName: ${name ?? "(automatic)"}\nAvatar: ${avatar}\nIssued: ${issuedAt}`;
}
