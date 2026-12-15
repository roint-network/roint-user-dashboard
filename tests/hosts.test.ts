import assert from "node:assert/strict";
import test from "node:test";

// The production split: roint.network for the site, app.roint.network for the app.
process.env.NEXT_PUBLIC_SITE_URL = "https://roint.network";
process.env.NEXT_PUBLIC_APP_URL = "https://app.roint.network/";
const { absoluteUrl, APP_HOST, appHostPath, appHref, goTo, isAppPath, siteHref } = await import("../app/lib/hosts.ts");

test("app paths are recognised exactly", () => {
  for (const path of ["/app", "/app/", "/app/nodes", "/app/verify/302babc01a8f7d64", "/app?x=1", "/app#manage"]) assert.ok(isAppPath(path), path);
  for (const path of ["/apple", "/apps", "/", "/explorer", "/docs/app", "https://roint.network/app"]) assert.ok(!isAppPath(path), path);
});

test("app pages live at the app host's root", () => {
  assert.equal(APP_HOST, "app.roint.network");
  assert.equal(appHref("/app"), "https://app.roint.network/");
  assert.equal(appHref("/app/nodes"), "https://app.roint.network/nodes");
  assert.equal(appHref("/app/add#manage"), "https://app.roint.network/add#manage");
  assert.equal(appHref("/app/api?tab=keys"), "https://app.roint.network/api?tab=keys");
  assert.equal(appHref("/explorer"), "/explorer");
  assert.equal(appHostPath("/app/transfer/302babc01a8f7d64"), "/transfer/302babc01a8f7d64");
});

test("public pages linked from the app go to the main site", () => {
  assert.equal(siteHref("/explorer"), "https://roint.network/explorer");
  assert.equal(siteHref("/fr/intelligence"), "https://roint.network/fr/intelligence");
  assert.equal(siteHref("/app/nodes"), "/app/nodes");
  assert.equal(siteHref("https://github.com/roint-network"), "https://github.com/roint-network");
  assert.equal(siteHref("//cdn.example"), "//cdn.example");
});

test("QR codes and share links point at the right host from either host", () => {
  for (const origin of ["https://roint.network", "https://app.roint.network"]) {
    assert.equal(absoluteUrl("/nodes/302babc01a8f7d64", origin), "https://roint.network/nodes/302babc01a8f7d64");
    assert.equal(absoluteUrl("/app/transfer/302babc01a8f7d64", origin), "https://app.roint.network/transfer/302babc01a8f7d64");
  }
});

test("goTo follows same-site paths only", () => {
  const pushed: string[] = [];
  const router = { push: (href: string) => { pushed.push(href); } };
  goTo(router, "/nodes/302babc01a8f7d64");
  assert.deepEqual(pushed, ["https://roint.network/nodes/302babc01a8f7d64"]);
  for (const path of ["//evil.example", "/\\evil.example", "/a\\b", "https://evil.example", "/a\tb", "nodes"]) goTo(router, path);
  assert.equal(pushed.length, 1);
});
