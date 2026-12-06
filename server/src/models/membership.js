import mongoose from "mongoose";

const membershipSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    facilityId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Facility",
      required: true
    },

    roles: {
      type: [
        {
          type: String,
          enum: ["ADMIN", "DOCTOR", "NURSE", "STAFF"]
        }
      ],
      required: true,
      default: undefined,
      validate: {
        validator(roles) {
          return (
            Array.isArray(roles) &&
            roles.length > 0 &&
            new Set(roles).size === roles.length
          );
        },
        message: "Provide at least one role, with no duplicates."
      }
    },

    status: {
      type: String,
      enum: ["ACTIVE", "REVOKED"],
      required: true,
      default: "ACTIVE"
    }
  },
  {
    timestamps: true
  }
);

membershipSchema.index(
  { userId: 1, facilityId: 1 },
  { unique: true }
);

membershipSchema.index(
  { facilityId: 1, status: 1 }
);

export const Membership = mongoose.model(
  "Membership",
  membershipSchema
);