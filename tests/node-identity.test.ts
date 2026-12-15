import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultNodeAvatar,
  defaultNodeName,
  isNodeAvatar,
  nodeIdentity,
  nodeIdentityMessage,
  nodeNameProblem,
  normalizeNodeName,
  typingNodeName,
  suggestNodeNames,
} from "../app/lib/node-identity.ts";

const ID = "410ba37ea7baab98";

test("automatic names and avatars are stable and can't collide with chosen names", () => {
  assert.equal(defaultNodeName(ID), defaultNodeName(ID));
  assert.match(defaultNodeName(ID), /^[a-z]+-[a-z]+-ab98$/);
  // Automatic names end in -xxxx (hex), which chosen names may not.
  assert.ok(nodeNameProblem(defaultNodeName(ID)));
  assert.ok(isNodeAvatar(defaultNodeAvatar(ID)));
});

test("the name standard", () => {
  for (const ok of ["kitchen-nose", "lab2", "kathmandu-balcony", "abc"]) assert.equal(nodeNameProblem(ok), null, ok);
  const bad: Record<string, RegExp> = {
    ab: /3–24/,
    ["a".repeat(25)]: /3–24/,
    "2fast": /letter/,
    "Hello": /lowercase/,
    "my_node": /lowercase/,
    "trailing-": /end/,
    "double--dash": /single/,
    "lab-beef": /reserved for automatic/,
    admin: /reserved/,
    "roint-official": /reserved/,
  };
  for (const [name, reason] of Object.entries(bad)) assert.match(nodeNameProblem(name) ?? "", reason, name);
});

test("normalizing input and suggestions", () => {
  assert.equal(normalizeNodeName("  My Kitchen_Nose "), "my-kitchen-nose");
  // Typing keeps the separator so the next word joins with a hyphen.
  let typed = "";
  for (const char of "Garage Air") typed = typingNodeName(typed + char);
  assert.equal(typed, "garage-air");
  const ideas = suggestNodeNames(ID, "Kathmandu");
  assert.ok(ideas.length >= 3);
  assert.ok(ideas.every((idea) => nodeNameProblem(idea) === null));
  assert.ok(ideas.some((idea) => idea.startsWith("kathmandu")));
});

test("display identity falls back to automatic values", () => {
  assert.deepEqual(nodeIdentity({ id: ID, name: "lab-nose", avatar: "flask" }), { name: "lab-nose", custom: true, avatar: "flask", verified: false });
  const auto = nodeIdentity({ id: ID, name: null, avatar: "not-an-avatar" });
  assert.equal(auto.custom, false);
  assert.equal(auto.name, defaultNodeName(ID));
  assert.equal(auto.avatar, defaultNodeAvatar(ID));
});

test("the signed identity message is exact", () => {
  assert.equal(
    nodeIdentityMessage(ID, null, "leaf", "2026-10-31T00:00:00.000Z"),
    `ROInt.network node identity\nNode: ${ID}\nName: (automatic)\nAvatar: leaf\nIssued: 2026-10-31T00:00:00.000Z`,
  );
});
