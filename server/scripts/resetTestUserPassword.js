import "dotenv/config";
import mongoose from "mongoose";
import argon2 from "argon2";
import { connectDatabase } from "../src/config/database.js";
import { User } from "../src/models/User.js";

async function resetTestUserPassword() {
  try {
    const password = process.env.SEED_USER_PASSWORD;

    if (!password) {
      throw new Error("SEED_USER_PASSWORD is missing");
    }

    await connectDatabase();

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id
    });

    const result = await User.updateOne(
      { emailNormalized: "test.user@example.com" },
      {
        $set: {
          passwordHash,
          passwordChangedAt: new Date()
        },
        $inc: { authVersion: 1 }
      },
      { runValidators: true }
    );

    if (result.matchedCount === 0) {
      throw new Error("Test user not found");
    }

    console.log("Test user password reset successfully.");
  } catch (error) {
    console.error("Password reset failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

resetTestUserPassword();