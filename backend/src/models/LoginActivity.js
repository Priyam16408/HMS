import mongoose from "mongoose";

const loginActivitySchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", default: null, index: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    email: { type: String, trim: true, lowercase: true, maxlength: 254 },
    ipAddress: { type: String, maxlength: 64 },
    userAgent: { type: String, maxlength: 500 },
    succeeded: { type: Boolean, required: true }
  },
  { timestamps: true }
);

loginActivitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });
loginActivitySchema.index({ hospitalId: 1, departmentId: 1, createdAt: -1 });

export default mongoose.model("LoginActivity", loginActivitySchema);
