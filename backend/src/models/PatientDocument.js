import mongoose from "mongoose";

const patientDocumentSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    originalName: { type: String, required: true, trim: true, maxlength: 200 },
    storageName: { type: String, required: true, unique: true, select: false },
    mimeType: { type: String, required: true, enum: ["application/pdf", "image/jpeg", "image/png"] },
    size: { type: Number, required: true, min: 1, max: 10 * 1024 * 1024 },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    deletedAt: { type: Date, default: null, index: true },
    deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null }
  },
  { timestamps: true }
);

patientDocumentSchema.index({ hospitalId: 1, patientId: 1, deletedAt: 1, createdAt: -1 });

export default mongoose.model("PatientDocument", patientDocumentSchema);
