import { test } from "node:test";
import assert from "node:assert/strict";
import { serverUrl } from "../benchmark/server.js";
import { readingOrder } from "../benchmark/reading-order.js";
import { median, percentile, summary } from "../benchmark/timing-summary.js";

test("the benchmark server defaults to localhost on the page's port", () => {
  assert.equal(serverUrl("", 8765), "http://localhost:8765");
  assert.equal(serverUrl("?mock=1", 8766), "http://localhost:8766");
});

test("?server= may name another port on this computer", () => {
  assert.equal(serverUrl("?server=http://localhost:9000", 8765), "http://localhost:9000");
  assert.equal(serverUrl("?server=http://127.0.0.1:9000/", 8765), "http://127.0.0.1:9000");
});

test("any server that is not on this computer is refused", () => {
  const bad = [
    "http://example.com", "http://localhost.example.com:8765", "http://localhost@example.com",
    "http://user:pw@localhost:8765", "https://localhost:8765", "ws://localhost:8765", "localhost:8765",
    "//example.com", "",
  ];
  for (const server of bad) {
    assert.equal(serverUrl(`?server=${encodeURIComponent(server)}`, 8765), null, server);
  }
});

test("the cue visits every non-blank Cell in reading order, once per pass", () => {
  const once = [{ row: 0, col: 0 }, { row: 0, col: 2 }, { row: 1, col: 1 }, { row: 1, col: 2 }];
  assert.deepEqual(readingOrder(["a b", " cd"], 1), once);
  assert.deepEqual(readingOrder(["a b", " cd"], 2), [...once, ...once]);
});

test("a timing summary has exactly the fields the server accepts", () => {
  const values = [5, 1, 4, 2, 3];
  assert.deepEqual(summary(values), { n: 5, median_ms: 3, p95_ms: 5, mean_ms: 3 });
  assert.deepEqual(values, [5, 1, 4, 2, 3]);          // not sorted in place
});

test("median of an even count and the 95th percentile", () => {
  assert.equal(median([4, 1, 3, 2]), 2.5);
  assert.equal(percentile([...Array(100).keys()], 0.95), 95);
});
