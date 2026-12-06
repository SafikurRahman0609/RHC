import mongoose from "mongoose";

const staffCallSchema = new mongoose.Schema(
  {
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Facility",
      required: true
    },
    doctorMembershipId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Membership",
      required: true
    },
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true
    },
    roomName: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ["CALLING", "ACCEPTED", "CANCELLED"],
      default: "CALLING",
      required: true
    }
  },
  { timestamps: true }
);

staffCallSchema.index(
  { doctorMembershipId: 1 },
  {
    name: "one_open_call_per_doctor_membership",
    unique: true,
    partialFilterExpression: { status: "CALLING" }
  }
);

export const StaffCall = mongoose.model("StaffCall", staffCallSchema);