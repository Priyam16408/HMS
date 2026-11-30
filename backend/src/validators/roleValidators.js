import { z } from "zod";

const permissionIds = z.array(
  z.string().regex(/^[a-f\d]{24}$/i, "Each permission must be a valid ID")
).max(256);

export const createRoleSchema = z.object({
  name: z.string().trim().min(2).max(80).refine((value) => /[a-z0-9]/i.test(value), "Role name must include a letter or number"),
  description: z.string().trim().max(300).optional().default(""),
  permissions: permissionIds.default([]),
  departmentScopedModules: z.array(z.string().trim().toLowerCase().min(1).max(80)).max(32).default([])
});

export const updateRoleSchema = z.object({
  name: z.string().trim().min(2).max(80).refine((value) => /[a-z0-9]/i.test(value), "Role name must include a letter or number").optional(),
  description: z.string().trim().max(300).optional(),
  permissions: permissionIds.optional(),
  departmentScopedModules: z.array(z.string().trim().toLowerCase().min(1).max(80)).max(32).optional(),
  isActive: z.boolean().optional()
}).refine((value) => Object.keys(value).length > 0, "At least one field is required");
