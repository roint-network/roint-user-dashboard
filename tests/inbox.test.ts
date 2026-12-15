import assert from "node:assert/strict";
import { test } from "node:test";
import { isBot, parseEmail, parseInbox } from "../app/lib/inbox.ts";

test("feedback can be just a rating, and a bad email is refused", () => {
  const ok = parseInbox({ kind: "feedback", rating: "great", message: "", page: "/explorer", locale: "ko" });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.rating, "great");
    assert.equal(ok.value.topic, null);
    assert.equal(ok.value.page, "/explorer");
  }
  assert.deepEqual(parseInbox({ kind: "feedback", message: "" }), { ok: false, error: "message" });
  assert.deepEqual(parseInbox({ kind: "feedback", message: "hello", email: "not-an-email" }), { ok: false, error: "email" });
});

test("contact needs an email and words; the topic falls back to a general question", () => {
  assert.deepEqual(parseInbox({ kind: "contact", message: "We run a school lab in Pokhara." }), { ok: false, error: "email" });
  assert.deepEqual(parseInbox({ kind: "contact", message: "short", email: "a@b.org" }), { ok: false, error: "message" });
  const ok = parseInbox({ kind: "contact", topic: "nonsense", email: " Ana@Lab.ORG ", message: "We run a school lab in Pokhara.", page: "https://evil.example" });
  assert.equal(ok.ok, true);
  if (ok.ok) {
    assert.equal(ok.value.topic, "question");
    assert.equal(ok.value.email, "ana@lab.org");
    assert.equal(ok.value.page, null);
    assert.equal(ok.value.rating, null);
  }
  assert.deepEqual(parseInbox({ kind: "spam", message: "x".repeat(20) }), { ok: false, error: "kind" });
});

test("long text is cut, honeypots and emails are checked", () => {
  const ok = parseInbox({ kind: "feedback", message: "x".repeat(5000) });
  assert.equal(ok.ok && ok.value.message.length, 4000);
  assert.equal(isBot({ website: "http://spam" }), true);
  assert.equal(isBot({ website: "" }), false);
  assert.equal(parseEmail("me@example.com"), "me@example.com");
  assert.equal(parseEmail("me@localhost"), null);
  assert.equal(parseEmail("<script>@x.com"), null);
});
