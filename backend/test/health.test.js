import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

test("GET /api/health returns service health", async () => {
  const response = await request(createApp()).get("/api/health");
  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.data.status, "healthy");
});

test("GET /api/health/ready includes database state", async () => {
  const response = await request(createApp()).get("/api/health/ready");
  assert.equal(response.status, 503);
  assert.equal(response.body.success, false);
  assert.equal(response.body.data.ready, false);
  assert.equal(response.body.data.database.status, "disconnected");
});

test("all responses include a request id", async () => {
  const response = await request(createApp())
    .get("/api/health")
    .set("x-request-id", "hms-phase-two-test");

  assert.equal(response.headers["x-request-id"], "hms-phase-two-test");
});

test("dashboard overview requires an authenticated user", async () => {
  const response = await request(createApp()).get("/api/dashboard/overview");
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, "UNAUTHORIZED");
});
