import test from "node:test";
import assert from "node:assert/strict";
import { assertPermissionDelegation } from "../src/services/delegationService.js";

test("non-admin cannot delegate permissions they do not have", () => {
  const req = {
    user: {
      role: {
        isSystemAdmin: false,
        permissions: [{ key: "patients:read" }],
        departmentScopedModules: []
      }
    }
  };
  assert.throws(
    () => assertPermissionDelegation(req, [{ key: "patients:delete", module: "patients" }]),
    { statusCode: 403 }
  );
});

test("department-scoped permission cannot be delegated as hospital-wide", () => {
  const req = {
    user: {
      role: {
        isSystemAdmin: false,
        permissions: [{ key: "patients:read" }],
        departmentScopedModules: ["patients"]
      }
    }
  };
  assert.throws(
    () => assertPermissionDelegation(req, [{ key: "patients:read", module: "patients" }], []),
    { statusCode: 403 }
  );
});
