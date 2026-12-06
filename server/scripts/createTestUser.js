import "dotenv/config";
import mongoose from "mongoose";
import argon2 from "argon2";
import { connectDatabase } from "../src/config/database.js";
import { User } from "../src/models/User.js";

async function createTestUser() {
  try {
    const password = process.env.SEED_USER_PASSWORD;

    if (!password) {
      throw new Error("SEED_USER_PASSWORD is missing");
    }

    await connectDatabase();
    await User.init();

    const email = "test.user@example.com";

    const existingUser = await User.findOne({
      emailNormalized: email
    });

    if (existingUser) {
      console.log("Test user already exists. Nothing changed.");
      return;
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id
    });

    await User.create({
      name: "Test User",
      emailNormalized: email,
      passwordHash
    });

    const savedUser = await User.findOne({
      emailNormalized: email
    }).select("name emailNormalized status");

    console.log("Saved user:", savedUser);
  } catch (error) {
    console.error("Could not create test user:", error.name);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

createTestUser();