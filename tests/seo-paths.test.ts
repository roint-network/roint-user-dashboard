import assert from "node:assert/strict";
import test from "node:test";
import { isHiddenFromSearch } from "../app/lib/seo-paths.ts";

test("hidden paths match like robots.txt: prefixes, with * for anything", () => {
  assert.ok(isHiddenFromSearch("/explorer/uploads", ["/explorer/uploads"]));
  assert.ok(isHiddenFromSearch("/explorer/uploads/abc", ["/explorer/uploads"]));
  assert.ok(isHiddenFromSearch("/nodes/302babc01a8f7d64", ["/nodes/*"]));
  assert.ok(!isHiddenFromSearch("/explorer", ["/explorer/uploads"]));
  assert.ok(!isHiddenFromSearch("/about", []));
});

test("a language version follows its English page", () => {
  assert.ok(isHiddenFromSearch("/fr/about", ["/about"]));
  assert.ok(isHiddenFromSearch("/ja/intelligence", ["/intelligence"]));
  assert.ok(!isHiddenFromSearch("/fr/support", ["/about"]));
});

test("pattern characters other than * are literal", () => {
  assert.ok(!isHiddenFromSearch("/blogXpost", ["/blog.post"]));
  assert.ok(isHiddenFromSearch("/blog.post", ["/blog.post"]));
});
