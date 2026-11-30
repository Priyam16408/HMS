import mongoose from "mongoose";

const hospitalSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    code: { type: String, required: true, trim: true, uppercase: true, maxlength: 24 },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

hospitalSchema.index({ code: 1 }, { unique: true });

export default mongoose.model("Hospital", hospitalSchema);
