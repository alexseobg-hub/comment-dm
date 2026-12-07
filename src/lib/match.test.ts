import { test } from "node:test";
import assert from "node:assert/strict";
import { normalize, textMatches, pickRule, renderMessage } from "./match.ts";

const base = { platforms: ["instagram", "facebook"], post_id: null, match_mode: "contains" as const, active: true };

test("normalize handles Cyrillic, case and emoji", () => {
  assert.equal(normalize("  ФАЙЛ!!! 🔥 моля "), "файл моля");
});

test("contains matches whole words only", () => {
  const r = { keywords: ["файл"], match_mode: "contains" as const };
  assert.ok(textMatches(r, "Искам ФАЙЛ, моля"));
  assert.ok(!textMatches(r, "файлове"));
});

test("exact needs the whole comment", () => {
  const r = { keywords: ["гайд"], match_mode: "exact" as const };
  assert.ok(textMatches(r, "Гайд!"));
  assert.ok(!textMatches(r, "дай гайд"));
});

test("post-specific rule wins over all-posts rule", () => {
  const rules = [
    { ...base, id: 1, keywords: ["файл"] },
    { ...base, id: 2, keywords: ["файл"], post_id: "p1" },
  ];
  assert.equal(pickRule(rules, "instagram", "p1", "файл")?.id, 2);
  assert.equal(pickRule(rules, "instagram", "p2", "файл")?.id, 1);
});

test("inactive and other-platform rules are skipped", () => {
  const rules = [
    { ...base, id: 1, keywords: ["файл"], active: false },
    { ...base, id: 2, keywords: ["файл"], platforms: ["tiktok"] },
  ];
  assert.equal(pickRule(rules, "instagram", undefined, "файл"), undefined);
});

test("renderMessage fills placeholders or appends link", () => {
  assert.equal(renderMessage("Здравей {name}: {link}", { name: "Ани", link: "https://x" }), "Здравей Ани: https://x");
  assert.equal(renderMessage("Ето го", { link: "https://x" }), "Ето го\n\nhttps://x");
});
