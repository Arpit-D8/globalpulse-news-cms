import test from "node:test";
import assert from "node:assert/strict";
import { slugify } from "../lib/utils/slug-core.mjs";

test("normalizes a title into a lowercase hyphenated slug", () => {
  assert.equal(slugify("Breaking News: Markets Rally"), "breaking-news-markets-rally");
});

test("trims whitespace and removes quote characters", () => {
  assert.equal(slugify('  "India's Growth"  '), "indias-growth");
});

test("collapses punctuation and repeated separators", () => {
  assert.equal(slugify("World---News / Update!!!"), "world-news-update");
});

test("returns an empty slug when input contains no ASCII letters or digits", () => {
  assert.equal(slugify("भारत"), "");
});

test("limits generated slugs to 90 characters", () => {
  assert.equal(slugify("a".repeat(120)).length, 90);
});

test("returns an empty slug for whitespace-only input", () => {
  assert.equal(slugify("   "), "");
});
