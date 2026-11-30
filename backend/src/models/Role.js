import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, trim: true, lowercase: true, maxlength: 90 },
    description: { type: String, trim: true, maxlength: 300, default: "" },
    permissions: [{ type: mongoose.Schema.Types.ObjectId, ref: "Permission" }],
    departmentScopedModules: [{ type: String, trim: true, lowercase: true }],
    isSystemAdmin: { type: Boolean, default: false, immutable: true },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

roleSchema.index({ hospitalId: 1, slug: 1 }, { unique: true });

export default mongoose.model("Role", roleSchema);
