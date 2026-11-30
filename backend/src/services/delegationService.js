import { ApiError } from "../utils/ApiError.js";

export function assertPermissionDelegation(req, targetPermissions, targetDepartmentScopedModules = []) {
  const actorRole = req.user.role;
  if (actorRole.isSystemAdmin) return;

  const actorPermissionKeys = new Set(actorRole.permissions.map((permission) => permission.key));
  const targetPermissionKeys = targetPermissions.map((permission) => permission.key);
  if (targetPermissionKeys.some((key) => !actorPermissionKeys.has(key))) {
    throw ApiError.forbidden("You cannot grant permissions that you do not have");
  }

  const targetModules = new Set(targetPermissions.map((permission) => permission.module));
  const targetScopedModules = new Set(targetDepartmentScopedModules);
  for (const module of actorRole.departmentScopedModules) {
    if (targetModules.has(module) && !targetScopedModules.has(module)) {
      throw ApiError.forbidden("You cannot grant hospital-wide access to a department-scoped permission");
    }
  }
}
