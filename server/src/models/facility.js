import mongoose from "mongoose";

const facilitySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    timeZone: {
      type: String,
      required: true,
      trim: true,
      validate: {
        validator(value) {
          try {
            new Intl.DateTimeFormat("en-US", {
              timeZone: value
            });
            return true;
          } catch {
            return false;
          }
        },
        message: "Provide a valid time zone."
      }
    },

    status: {
      type: String,
      enum: ["ACTIVE", "SUSPENDED"],
      required: true,
      default: "ACTIVE"
    }
  },
  {
    timestamps: true
  }
);

export const Facility = mongoose.model("Facility", facilitySchema);