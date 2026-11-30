"use strict";

// Run after Hugo has produced public/search.json. No external dependencies.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { prepareRecord, rankRecords, restoreFilterState } = require("../static/js/docs.js");
const { records } = JSON.parse(fs.readFileSync("public/search.json", "utf8"));
assert(records.length > 0, "documentation index is empty");
for (const record of records) {
  assert(record.title.trim(), "Missing title: " + record.url);
  assert(record.url, "Missing URL: " + record.id);
}
const prepared = records.map(prepareRecord);
const find = (query, id) => assert(rankRecords(prepared, query).some(({ record }) => record.id === id), query + " did not find " + id);
find("base64 -w0", "secret-in-log");
find("codeinjectioncritical", "code-injection");
find("Kosuke Fujioka", "fujioka");
find("Hikaru Egashira", "hikae");
find("Atsushi Sada", "sada");
const longRule = records.find((record) => record.id === "secret-in-log");
assert(longRule.text.length > 8000, "long reference was truncated");
assert.deepEqual(restoreFilterState({ query: "runtime", selected: "goat", limit: 24 }, ["all", "goat"], 12, 71),
  { query: "runtime", selected: "goat", limit: 24 });
assert.deepEqual(restoreFilterState({ query: "code injection", selected: "security", limit: null }, ["all", "security"], Infinity, 48),
  { query: "code injection", selected: "security", limit: Infinity });
assert.deepEqual(restoreFilterState({ query: "old", selected: "removed", limit: -1 }, ["all"], 12, 71),
  { query: "old", selected: "all", limit: 12 });
assert.equal(restoreFilterState(null, ["all"], 12, 71), null);
assert.equal(restoreFilterState({ query: 4 }, ["all"], 12, 71), null);
console.log("Documentation search and history-state regression checks passed.");
