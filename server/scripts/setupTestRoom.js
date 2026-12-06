import "dotenv/config";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { Facility } from "../src/models/facility.js";
import { Room } from "../src/models/room.js";

async function setupTestRoom() {
  try {
    await connectDatabase();
    await Room.init();

    const facility = await Facility.findById(
      "6afd50768ca26b334ba2d2f4"
    );

    if (!facility || facility.status !== "ACTIVE") {
      throw new Error("The active demo facility was not found.");
    }

    let room = await Room.findOne({
      facilityId: facility._id,
      nameNormalized: "consultation room 1"
    });

    if (!room) {
      room = await Room.create({
        facilityId: facility._id,
        name: "Consultation Room 1"
      });

      console.log("Created demo room.");
    } else {
      console.log("Demo room already exists. Nothing changed.");
    }

    console.log({
      roomId: room._id.toString(),
      facilityId: room.facilityId.toString(),
      name: room.name,
      status: room.status
    });
  } catch (error) {
    console.error("Room setup failed:", error.name, error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

setupTestRoom();