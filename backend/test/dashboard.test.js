import test from "node:test";
import assert from "node:assert/strict";
import { createDailySeries, utcDayStart } from "../src/services/dashboardService.js";

test("dashboard activity fills every day and combines counts by category", () => {
  const start = new Date("2026-11-17T00:00:00.000Z");
  const points = createDailySeries(start, 3, [
    { _id: { date: "2026-11-17", kind: "login", succeeded: true }, count: 4 },
    { _id: { date: "2026-11-17", kind: "login", succeeded: false }, count: 1 },
    { _id: { date: "2026-11-19", kind: "account" }, count: 2 },
    { _id: { date: "2026-11-20", kind: "account" }, count: 99 }
  ]);

  assert.equal(points.length, 3);
  assert.deepEqual(points.map(({ date }) => date), ["2026-11-17", "2026-11-18", "2026-11-19"]);
  assert.equal(points[0].successfulLogins, 4);
  assert.equal(points[0].failedLogins, 1);
  assert.equal(points[1].accountsCreated, 0);
  assert.equal(points[2].accountsCreated, 2);
});

test("dashboard dates are normalized to the start of the UTC day", () => {
  assert.equal(
    utcDayStart(new Date("2026-11-19T18:31:34.814+05:30")).toISOString(),
    "2026-11-19T00:00:00.000Z"
  );
});
