export const PERMISSION_ACTIONS = Object.freeze([
  "create",
  "read",
  "update",
  "delete",
  "approve",
  "cancel",
  "export",
  "print"
]);

export const PERMISSION_MODULES = Object.freeze([
  "dashboard",
  "users",
  "roles",
  "departments",
  "patients",
  "appointments",
  "opd",
  "ipd",
  "emergency",
  "doctors",
  "nursing",
  "laboratory",
  "radiology",
  "pharmacy",
  "billing",
  "insurance",
  "inventory",
  "operation-theatre",
  "wards",
  "hr",
  "reports",
  "settings"
]);

export const PERMISSION_CATALOG = Object.freeze(
  PERMISSION_MODULES.flatMap((module) =>
    PERMISSION_ACTIONS.map((action) => ({
      key: `${module}:${action}`,
      module,
      action,
      description: `${action[0].toUpperCase()}${action.slice(1)} ${module}`
    }))
  )
);
