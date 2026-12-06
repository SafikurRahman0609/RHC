import "dotenv/config";
import mongoose from "mongoose";
import argon2 from "argon2";
import { connectDatabase } from "../src/config/database.js";
import { User } from "../src/models/User.js";

async function verifyTestUser() {
  try {
    const password = process.env.SEED_USER_PASSWORD;

    if (!password) {
      throw new Error("SEED_USER_PASSWORD is missing");
    }

    await connectDatabase();

    const user = await User.findOne({
      emailNormalized: "test.user@example.com"
    }).select("+passwordHash");

    if (!user) {
      throw new Error("Test user not found");
    }

    const correctPasswordMatches = await argon2.verify(
      user.passwordHash,
      password
    );

    const wrongPasswordMatches = await argon2.verify(
      user.passwordHash,
      password + "-wrong"
    );

    console.log("Correct password matches:", correctPasswordMatches);
    console.log("Wrong password matches:", wrongPasswordMatches);
  } catch (error) {
    console.error("Verification failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

verifyTestUser();