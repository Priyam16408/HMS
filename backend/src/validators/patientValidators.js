import { z } from "zod";

const optionalTrimmedString = (max) => z.string().trim().max(max).optional().default("");
const phone = z.string().trim().max(30).regex(/^[+()\d.\-\s]*$/, "Enter a valid phone number").optional().default("");
const email = z.string().trim().email().max(254).transform((value) => value.toLowerCase());
const optionalEmail = z.union([z.literal(""), email]).optional().default("");
const historyItem = z.object({
  condition: z.string().trim().min(1).max(160),
  notes: optionalTrimmedString(1000),
  recordedAt: z.coerce.date().optional()
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20)
});
const allergyItem = z.object({
  substance: z.string().trim().min(1).max(120),
  reaction: optionalTrimmedString(300),
  severity: z.enum(["unknown", "mild", "moderate", "severe"]).default("unknown")
});
const emergencyContact = z.object({
  name: z.string().trim().min(1).max(120),
  relationship: optionalTrimmedString(60),
  phone: z.string().trim().min(1).max(30).regex(/^[+()\d.\-\s]+$/, "Enter a valid phone number"),
  email: optionalEmail
});
const address = z.object({
  line1: optionalTrimmedString(160),
  line2: optionalTrimmedString(160),
  city: optionalTrimmedString(100),
  state: optionalTrimmedString(100),
  postalCode: optionalTrimmedString(20),
  country: optionalTrimmedString(100)
}).optional().default({});
const dateOfBirth = z.string().date().transform((value) => new Date(`${value}T00:00:00.000Z`))
  .refine((value) => value <= new Date(), "Date of birth cannot be in the future")
  .nullable()
  .optional()
  .default(null);

const patientFields = {
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
  preferredName: optionalTrimmedString(80),
  dateOfBirth,
  sexAtBirth: z.enum(["female", "male", "intersex", "unknown"]).default("unknown"),
  genderIdentity: optionalTrimmedString(80),
  bloodGroup: z.enum(["unknown", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).default("unknown"),
  phone,
  alternatePhone: phone,
  email: optionalEmail,
  address,
  emergencyContacts: z.array(emergencyContact).max(5).default([]),
  allergies: z.array(allergyItem).max(100).default([]),
  medicalHistory: z.array(historyItem).max(100).default([])
};

export const createPatientSchema = z.object({
  ...patientFields,
  departmentId: z.string().regex(/^[a-f\d]{24}$/i).nullable().optional()
}).refine((patient) => patient.phone || patient.email || patient.emergencyContacts.length > 0, {
  message: "Provide at least one patient contact method or emergency contact",
  path: ["phone"]
});

export const updatePatientSchema = z.object({
  firstName: patientFields.firstName.optional(),
  lastName: patientFields.lastName.optional(),
  preferredName: patientFields.preferredName.optional(),
  dateOfBirth: patientFields.dateOfBirth.optional(),
  sexAtBirth: patientFields.sexAtBirth.optional(),
  genderIdentity: patientFields.genderIdentity.optional(),
  bloodGroup: patientFields.bloodGroup.optional(),
  phone: patientFields.phone.optional(),
  alternatePhone: patientFields.alternatePhone.optional(),
  email: patientFields.email.optional(),
  address: address.optional(),
  emergencyContacts: z.array(emergencyContact).max(5).optional(),
  allergies: z.array(allergyItem).max(100).optional(),
  medicalHistory: z.array(historyItem).max(100).optional()
}).refine((patient) => Object.keys(patient).length > 0, "At least one field is required");

export const patientListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  sexAtBirth: z.enum(["female", "male", "intersex", "unknown"]).optional(),
  bloodGroup: z.enum(["unknown", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"]).optional(),
  createdFrom: z.string().date().optional(),
  createdTo: z.string().date().optional()
}).refine(
  (query) => !query.createdFrom || !query.createdTo || query.createdFrom <= query.createdTo,
  { message: "createdFrom must be before or equal to createdTo", path: ["createdTo"] }
);
