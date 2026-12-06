import { StaffCall } from "../models/staffcall.js";
import { requireRole } from "../middleware/requireRole.js";
import { Room } from "../models/room.js";
import { Router } from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import {
  requireActiveFacilityMembership
} from "../middleware/requireActiveFacilityMembership.js";

export const facilitiesRouter = Router();

facilitiesRouter.get(
  "/:facilityId",
  requireAuth,
  requireActiveFacilityMembership,
  (req, res) => {
    return res.json({
      facility: {
        id: req.facility._id.toString(),
        name: req.facility.name,
        timeZone: req.facility.timeZone
      },
      membership: {
        id: req.membership._id.toString(),
        roles: req.membership.roles
      }
    });
  }
);


facilitiesRouter.get(
  "/:facilityId/check-doctor",
  requireAuth,
  requireActiveFacilityMembership,
  requireRole("DOCTOR"),
  (req, res) => {
    return res.json({
      message: "Doctor access allowed."
    });
  }
);

facilitiesRouter.get(
  "/:facilityId/check-staff",
  requireAuth,
  requireActiveFacilityMembership,
  requireRole("NURSE", "STAFF"),
  (req, res) => {
    return res.json({
      message: "Staff access allowed."
    });
  }
);

facilitiesRouter.get(
  "/:facilityId/rooms",
  requireAuth,
  requireActiveFacilityMembership,
  async (req, res) => {
    try {
      const rooms = await Room.find({
        facilityId: req.facility._id,
        status: "ACTIVE"
      })
        .select("_id name")
        .sort({ name: 1 });

      return res.json({
        rooms: rooms.map((room) => ({
          id: room._id.toString(),
          name: room.name
        }))
      });
    } catch (error) {
      console.error("Room listing failed:", error.name);

      return res.status(500).json({
        message: "Unable to load rooms."
      });
    }
  }
);

facilitiesRouter.post(
  "/:facilityId/calls",
  requireAuth,
  requireActiveFacilityMembership,
  requireRole("DOCTOR"),
  async (req, res) => {
    const roomId = req.body?.roomId;

    if (typeof roomId !== "string" || !/^[a-fA-F0-9]{24}$/.test(roomId)) {
      return res.status(400).json({ message: "Choose a valid room." });
    }

    try {
      const room = await Room.findOne({
        _id: roomId,
        facilityId: req.facility._id,
        status: "ACTIVE"
      }).select("_id name");

      if (!room) {
        return res.status(404).json({
          message: "That room is unavailable in this facility."
        });
      }

      const call = await StaffCall.create({
        facilityId: req.facility._id,
        doctorMembershipId: req.membership._id,
        roomId: room._id,
        roomName: room.name
      });

      return res.status(201).json({
        call: {
          id: call._id.toString(),
          roomId: call.roomId.toString(),
          roomName: call.roomName,
          status: call.status,
          createdAt: call.createdAt
        }
      });
    } catch (error) {
      if (error.code === 11000 && error.keyPattern?.doctorMembershipId) {
        return res.status(409).json({
          message: "You already have an open call in this facility."
        });
      }

      console.error("Staff call creation failed:", error.name);
      return res.status(500).json({ message: "Unable to create the call." });
    }
  }
);