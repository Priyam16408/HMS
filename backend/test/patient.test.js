import test from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { createApp } from "../src/app.js";
import { createPatientSchema, patientListQuerySchema } from "../src/validators/patientValidators.js";
import { formatUHID, getPatientSequenceKey } from "../src/utils/patientIdentifiers.js";
import { createStorageName, inspectDocument, sanitizeOriginalName } from "../src/utils/documentFile.js";

test("patient registration validates demographics and normalizes email/date", () => {
  const result = createPatientSchema.safeParse({
    firstName: "  Alex ",
    lastName: "Patient",
    email: "ALEX@example.com",
    dateOfBirth: "1990-04-03",
    phone: "+1 (555) 123-4567"
  });
  assert.equal(result.success, true);
  assert.equal(result.data.firstName, "Alex");
  assert.equal(result.data.email, "alex@example.com");
  assert.equal(result.data.dateOfBirth.toISOString(), "1990-04-03T00:00:00.000Z");
});

test("patient registration requires a way to contact the patient or an emergency contact", () => {
  const result = createPatientSchema.safeParse({
    firstName: "Alex",
    lastName: "Patient"
  });
  assert.equal(result.success, false);
  assert.ok(result.error.issues.some((issue) => issue.message.includes("contact method")));
});

test("patient list validates date filters and pagination", () => {
  assert.equal(patientListQuerySchema.safeParse({ page: "2", limit: "50" }).success, true);
  assert.equal(patientListQuerySchema.safeParse({ createdFrom: "2026-03-10", createdTo: "2026-03-01" }).success, false);
});

test("UHID sequence is hospital- and month-specific", () => {
  const date = new Date("2026-11-19T23:59:00Z");
  assert.equal(getPatientSequenceKey("hospital-1", date), "hospital-1:patient:202611");
  assert.equal(formatUHID("DEMO", date, 42), "DEMO-2611-000042");
});

test("document types are verified from file signatures and storage names are generated", () => {
  assert.equal(inspectDocument(Buffer.from("%PDF-1.7")).mimeType, "application/pdf");
  assert.equal(inspectDocument(Buffer.from("<html>")), null);
  assert.match(createStorageName(".pdf"), /^[0-9a-f-]{36}\.pdf$/i);
  assert.equal(sanitizeOriginalName("C:\\private\\patient.pdf"), "patient.pdf");
});

test("patient APIs require an authenticated and authorized session", async () => {
  const listResponse = await request(createApp()).get("/api/patients");
  const uploadResponse = await request(createApp())
    .post("/api/patients/507f1f77bcf86cd799439011/documents")
    .set("Origin", "http://localhost:5173")
    .attach("file", Buffer.from("%PDF-1.7"), "record.pdf");
  assert.equal(listResponse.status, 401);
  assert.equal(uploadResponse.status, 401);
});
