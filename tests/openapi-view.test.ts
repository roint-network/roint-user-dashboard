import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fields, groups, operations, requestUrl, samples, typeLabel, type Spec } from "../app/lib/openapi-view.ts";

const spec = JSON.parse(readFileSync("app/lib/openapi-v1.json", "utf8")) as Spec;

test("every operation is rendered once, grouped by tag", () => {
  const all = operations(spec);
  const documented = Object.values(spec.paths).reduce((sum, methods) => sum + Object.keys(methods).length, 0);
  assert.equal(all.length, documented);
  assert.equal(groups(spec).reduce((sum, group) => sum + group.operations.length, 0), documented);
  assert.equal(new Set(all.map((op) => op.id)).size, all.length, "operation ids are unique");
});

test("schemas resolve through $ref and allOf into field lists", () => {
  const nodeDetail = operations(spec).find((op) => op.id === "getNode")!.responses.find((response) => response.status === "200")!;
  const data = nodeDetail.fields.find((field) => field.name === "data")!;
  const names = data.children.map((field) => field.name);
  for (const name of ["id", "simulated", "firmware", "purpose", "onChain"]) assert.ok(names.includes(name), `NodeDetail has ${name}`);
  assert.equal(typeLabel(spec, { $ref: "#/components/schemas/NodeId" }), "string");
  assert.ok(fields(spec, { $ref: "#/components/schemas/Page" }).every((field) => field.required));
});

test("parameters carry examples and allowed values; URLs and samples are built from them", () => {
  const listNodes = operations(spec).find((op) => op.id === "listNodes")!;
  assert.deepEqual(listNodes.params.find((param) => param.name === "origin")!.values, ["real", "simulated", "all"]);
  const getNode = operations(spec).find((op) => op.id === "getNode")!;
  assert.equal(getNode.params[0]!.example, "302babc01a8f7d64");
  const url = requestUrl("https://roint.network/v1", listNodes, { origin: "real", limit: "5" });
  assert.equal(url, "https://roint.network/v1/nodes?limit=5&origin=real");
  const code = samples(listNodes, url, true);
  assert.match(code.curl, /X-API-Key: YOUR_API_KEY/);
  assert.match(code.python, /requests\.get/);
  const predict = operations(spec).find((op) => op.id === "predict")!;
  assert.match(samples(predict, "u", false).js, /method: "POST"/);
});
