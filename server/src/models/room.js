import mongoose from "mongoose";

const roomSchema = new mongoose.Schema(
  {
    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Facility",
      required: true
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },

    nameNormalized: {
      type: String,
      required: true
    },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE"],
      required: true,
      default: "ACTIVE"
    }
  },
  {
    timestamps: true
  }
);

roomSchema.pre("validate", function () {
  if (typeof this.name === "string") {
    this.name = this.name.trim().replace(/\s+/g, " ");
    this.nameNormalized = this.name.toLowerCase();
  }
});

roomSchema.index(
  { facilityId: 1, nameNormalized: 1 },
  { unique: true }
);

export const Room = mongoose.model("Room", roomSchema);