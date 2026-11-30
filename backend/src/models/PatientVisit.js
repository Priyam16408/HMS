import mongoose from "mongoose";

const patientVisitSchema = new mongoose.Schema(
  {
    hospitalId: { type: mongoose.Schema.Types.ObjectId, ref: "Hospital", required: true, index: true },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true, index: true },
    patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true, index: true },
    visitType: { type: String, enum: ["opd", "ipd", "emergency", "follow-up"], required: true },
    status: { type: String, enum: ["scheduled", "in-progress", "completed", "cancelled"], required: true },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date, default: null }
  },
  { timestamps: true }
);

patientVisitSchema.index({ hospitalId: 1, patientId: 1, startedAt: -1 });

export default mongoose.model("PatientVisit", patientVisitSchema);
