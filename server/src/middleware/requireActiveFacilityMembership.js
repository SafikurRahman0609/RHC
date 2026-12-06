import { Membership } from "../models/membership.js";
import { Facility } from "../models/facility.js";

export async function requireActiveFacilityMembership(req, res, next) {
  const { facilityId } = req.params;

  if (!req.user) {
    return res.status(401).json({
      message: "Not signed in."
    });
  }

  if (
    typeof facilityId !== "string" ||
    !/^[a-fA-F0-9]{24}$/.test(facilityId)
  ) {
    return res.status(400).json({
      message: "Invalid facility ID."
    });
  }

  try {
    const membership = await Membership.findOne({
      userId: req.user._id,
      facilityId,
      status: "ACTIVE"
    }).select("_id userId facilityId roles");

    if (!membership) {
      return res.status(403).json({
        message: "You do not have access to this facility."
      });
    }

    const facility = await Facility.findOne({
      _id: facilityId,
      status: "ACTIVE"
    }).select("_id name timeZone");

    if (!facility) {
      return res.status(403).json({
        message: "You do not have access to this facility."
      });
    }

    req.membership = membership;
    req.facility = facility;
  } catch (error) {
    console.error("Facility access check failed:", error.name);

    return res.status(500).json({
      message: "Unable to check facility access."
    });
  }

  return next();
}