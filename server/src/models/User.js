import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    name: {
      type: String,
      required: true,
      trim: true
    },

    emailNormalized: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },

    passwordHash: {
      type: String,
      required: true,
      select: false
    },

    status: {
      type: String,
      enum: ["ACTIVE", "SUSPENDED"],
      default: "ACTIVE"
    },

    emailVerifiedAt: {
      type: Date,
      default: null
    },

    authVersion: {
      type: Number,
      default: 0
    },

    passwordChangedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

userSchema.index(
  { emailNormalized: 1 },
  { unique: true }

);

export const User = mongoose.model("User", userSchema);