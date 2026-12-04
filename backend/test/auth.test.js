import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";

const trustedOrigin = "http://localhost:5173";

test("login rejects malformed credentials before querying the database", async () => {
  const response = await request(createApp())
    .post("/api/auth/login")
    .set("Origin", trustedOrigin)
    .send({ email: "not-an-email" });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, "BAD_REQUEST");
});

test("hospital registration rejects malformed details before writing to the database", async () => {
  const response = await request(createApp())
    .post("/api/auth/register")
    .set("Origin", trustedOrigin)
    .send({ hospitalName: "Example Hospital", hospitalCode: "invalid code" });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.error.code, "BAD_REQUEST");
});

test("login accepts the local Vite fallback origin in development", async () => {
  const origin = "http://localhost:5174";
  const response = await request(createApp())
    .post("/api/auth/login")
    .set("Origin", origin)
    .send({ email: "not-an-email" });

  assert.equal(response.status, 400);
  assert.equal(response.headers["access-control-allow-origin"], origin);
});

test("mutating API requests reject an untrusted origin", async () => {
  const response = await request(createApp())
    .post("/api/auth/login")
    .set("Origin", "https://attacker.example")
    .send({});

  assert.equal(response.status, 403);
  assert.equal(response.body.error.code, "UNTRUSTED_ORIGIN");
});

test("authentication routes require a valid session", async () => {
  const response = await request(createApp()).get("/api/auth/me");
  assert.equal(response.status, 401);
  assert.equal(response.body.error.code, "UNAUTHORIZED");
});

test("user administration endpoints require authentication", async () => {
  const response = await request(createApp()).get("/api/users");
  assert.equal(response.status, 401);
});
