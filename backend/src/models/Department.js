import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 24 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

departmentSchema.index({ hospitalId: 1, code: 1 }, { unique: true });

export default mongoose.model("Department", departmentSchema);
