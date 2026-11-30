import mongoose from "mongoose";

const sequenceSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: Number, required: true, min: 0 }
  },
  { timestamps: true }
);

export default mongoose.model("Sequence", sequenceSchema);
