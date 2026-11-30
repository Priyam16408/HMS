import test from "node:test";
import assert from "node:assert/strict";
import { authorize } from "../src/middlewares/authorize.js";

function runAuthorization(role, departmentId, module, action) {
  const req = {
    user: {
      role,
      departmentId: departmentId ? { _id: departmentId } : null
    }
  };
  let error;
  authorize(module, action)(req, {}, (nextError) => {
    error = nextError;
  });
  return { req, error };
}

test("system administrator bypasses individual permission entries", () => {
  const { req, error } = runAuthorization(
    { isSystemAdmin: true, permissions: [], departmentScopedModules: [] },
    "department-id",
    "patients",
    "delete"
  );
  assert.equal(error, undefined);
  assert.equal(req.permissionScope, "hospital");
});

test("role permissions can be restricted to the assigned department", () => {
  const { req, error } = runAuthorization(
    {
      isSystemAdmin: false,
      permissions: [{ module: "patients", action: "read" }],
      departmentScopedModules: ["patients"]
    },
    "department-id",
    "patients",
    "read"
  );
  assert.equal(error, undefined);
  assert.equal(req.permissionScope, "department");
});

test("department-scoped permission requires an assigned department", () => {
  const { error } = runAuthorization(
    {
      isSystemAdmin: false,
      permissions: [{ module: "patients", action: "read" }],
      departmentScopedModules: ["patients"]
    },
    null,
    "patients",
    "read"
  );
  assert.equal(error?.statusCode, 403);
});

test("missing permission is denied", () => {
  const { error } = runAuthorization(
    { isSystemAdmin: false, permissions: [], departmentScopedModules: [] },
    "department-id",
    "patients",
    "delete"
  );
  assert.equal(error?.statusCode, 403);
});
