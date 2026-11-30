import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Must be a valid ID");
const password = z.string().min(12).max(72).refine(
  (value) => Buffer.byteLength(value, "utf8") <= 72,
  "Password must not exceed 72 UTF-8 bytes"
);
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const name = z.string().trim().min(1).max(80);

export const createUserSchema = z.object({
  firstName: name,
  lastName: name,
  email,
  phone: z.string().trim().max(30).optional().default(""),
  password,
  roleId: objectId,
  departmentId: objectId.nullable().optional().default(null)
});

export const updateUserSchema = z.object({
  firstName: name.optional(),
  lastName: name.optional(),
  phone: z.string().trim().max(30).optional(),
  roleId: objectId.optional(),
  departmentId: objectId.nullable().optional(),
  status: z.enum(["active", "inactive"]).optional()
}).refine((value) => Object.keys(value).length > 0, "At least one field is required");

export const userListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: z.enum(["active", "inactive"]).optional(),
  departmentId: objectId.optional()
});
