import { ApiError } from "../utils/ApiError.js";

export function authorize(module, action) {
  return function authorizePermission(req, res, next) {
    const role = req.user?.role;
    if (!role) {
      return next(ApiError.unauthorized());
    }

    if (role.isSystemAdmin) {
      req.permissionScope = "hospital";
      return next();
    }

    const permission = role.permissions.find(
      (item) => item.module === module && item.action === action
    );
    if (!permission) {
      return next(ApiError.forbidden("You do not have permission to perform this action"));
    }

    req.permissionScope = role.departmentScopedModules.includes(module) ? "department" : "hospital";
    if (req.permissionScope === "department" && !req.user.departmentId) {
      return next(ApiError.forbidden("No department is assigned to this account"));
    }
    next();
  };
}
