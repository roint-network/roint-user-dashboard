import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

const spec = JSON.parse(readFileSync("app/lib/openapi-v1.json", "utf8")) as { openapi: string; paths: Record<string, Record<string, unknown>> };

test("the served spec is OpenAPI 3.1", () => {
  assert.equal(spec.openapi, "3.1.0");
});

test("every documented /v1 path and method has a route handler", () => {
  for (const [path, operations] of Object.entries(spec.paths)) {
    const file = `app/v1${path === "/" ? "" : path.replace(/\{(\w+)\}/g, "[$1]")}/route.ts`;
    assert.ok(existsSync(file), `${path} → missing ${file}`);
    const source = readFileSync(file, "utf8");
    for (const method of Object.keys(operations)) {
      assert.match(source, new RegExp(`export (async )?function ${method.toUpperCase()}\\b`), `${path} → ${file} has no ${method.toUpperCase()} handler`);
    }
    assert.match(source, /export const OPTIONS = preflight/, `${file} answers CORS preflight`);
  }
});
