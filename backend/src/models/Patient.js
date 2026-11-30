import mongoose from "mongoose";

const emergencyContactSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    relationship: { type: String, trim: true, maxlength: 60, default: "" },
    phone: { type: String, required: true, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" }
  },
  { _id: false }
);

const allergySchema = new mongoose.Schema(
  {
    substance: { type: String, required: true, trim: true, maxlength: 120 },
    reaction: { type: String, trim: true, maxlength: 300, default: "" },
    severity: { type: String, enum: ["unknown", "mild", "moderate", "severe"], default: "unknown" }
  },
  { _id: false }
);

const medicalHistorySchema = new mongoose.Schema(
  {
    condition: { type: String, required: true, trim: true, maxlength: 160 },
    notes: { type: String, trim: true, maxlength: 1000, default: "" },
    recordedAt: { type: Date, default: Date.now }
  },
  { _id: false }
);

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, trim: true, maxlength: 160, default: "" },
    line2: { type: String, trim: true, maxlength: 160, default: "" },
    city: { type: String, trim: true, maxlength: 100, default: "" },
    state: { type: String, trim: true, maxlength: 100, default: "" },
    postalCode: { type: String, trim: true, maxlength: 20, default: "" },
    country: { type: String, trim: true, maxlength: 100, default: "" }
  },
  { _id: false }
);

const patientSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    departmentIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Department" }],
    uhid: { type: String, required: true, trim: true, uppercase: true },
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    preferredName: { type: String, trim: true, maxlength: 80, default: "" },
    dateOfBirth: { type: Date, default: null },
    sexAtBirth: {
      type: String,
      enum: ["female", "male", "intersex", "unknown"],
      default: "unknown"
    },
    genderIdentity: { type: String, trim: true, maxlength: 80, default: "" },
    bloodGroup: {
      type: String,
      enum: ["unknown", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      default: "unknown"
    },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    alternatePhone: { type: String, trim: true, maxlength: 30, default: "" },
    email: { type: String, trim: true, lowercase: true, maxlength: 254, default: "" },
    address: { type: addressSchema, default: () => ({}) },
    emergencyContacts: { type: [emergencyContactSchema], default: [] },
    allergies: { type: [allergySchema], default: [] },
    medicalHistory: { type: [medicalHistorySchema], default: [] },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    deletedAt: { type: Date, default: null, index: true },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

patientSchema.index({ hospitalId: 1, uhid: 1 }, { unique: true });
patientSchema.index({ hospitalId: 1, departmentIds: 1, deletedAt: 1, createdAt: -1 });
patientSchema.index({ hospitalId: 1, phone: 1 });
patientSchema.index({ hospitalId: 1, lastName: 1, firstName: 1 });

export default mongoose.model("Patient", patientSchema);
