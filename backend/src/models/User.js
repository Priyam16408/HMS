import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null, index: true },
    role: { type: mongoose.Schema.Types.ObjectId, ref: "Role", required: true, index: true },
    firstName: { type: String, required: true, trim: true, maxlength: 80 },
    lastName: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, trim: true, maxlength: 30, default: "" },
    passwordHash: { type: String, required: true, select: false },
    status: { type: String, enum: ["active", "inactive"], default: "active", index: true },
    sessionVersion: { type: Number, default: 0, select: false },
    resetTokenHash: { type: String, select: false, default: undefined },
    resetTokenExpiresAt: { type: Date, select: false, default: undefined },
    lastLoginAt: { type: Date, default: null }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.passwordHash;
        delete ret.sessionVersion;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpiresAt;
        return ret;
      }
    }
  }
);

userSchema.index({ hospitalId: 1, email: 1 }, { unique: true });
userSchema.index({ hospitalId: 1, departmentId: 1, status: 1 });

export default mongoose.model("User", userSchema);
