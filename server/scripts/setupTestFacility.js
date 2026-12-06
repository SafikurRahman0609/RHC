import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { User } from "../src/models/User.js";
import { Facility } from "../src/models/facility.js";
import { Membership } from "../src/models/membership.js";

async function setupTestFacility() {
  try {
    await connectDatabase();

    // Wait for the models' indexes, including membership uniqueness.
    await Facility.init();
    await Membership.init();

    const user = await User.findOne({
      emailNormalized: "test.user@example.com"
    });

    if (!user || user.status !== "ACTIVE") {
      throw new Error("An active test user is required.");
    }

    let facility = await Facility.findOne({
      name: "RHC Demo Facility"
    });

    if (!facility) {
      facility = await Facility.create({
        name: "RHC Demo Facility",
        timeZone: "Asia/Kolkata"
      });

      console.log("Created demo facility.");
    } else {
      console.log("Demo facility already exists.");
    }

    if (facility.status !== "ACTIVE") {
      throw new Error("The demo facility is suspended.");
    }

    let membership = await Membership.findOne({
      userId: user._id,
      facilityId: facility._id
    });

    if (!membership) {
      membership = await Membership.create({
        userId: user._id,
        facilityId: facility._id,
        roles: ["ADMIN", "DOCTOR"]
      });

      console.log("Created test membership.");
    } else {
      console.log("Membership already exists. Nothing changed.");
    }

    console.log({
      user: user.name,
      facility: facility.name,
      facilityId: facility._id.toString(),
      membershipId: membership._id.toString(),
      roles: membership.roles,
      status: membership.status
    });
  } catch (error) {
    console.error("Test setup failed:", error.name, error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

setupTestFacility();