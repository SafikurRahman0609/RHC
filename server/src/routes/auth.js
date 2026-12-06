import { Membership } from "../models/membership.js";
import { Facility } from "../models/facility.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { Router } from "express";
import argon2 from "argon2";
import { rateLimit } from "express-rate-limit";
import { User } from "../models/User.js";

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts. Try again later." }
});

authRouter.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password ||
      email.length > 254 ||
      password.length > 1024
    ) {
      return res.status(400).json({
        message: "Provide a valid email and password."
      });
    }

    const user = await User.findOne({
      emailNormalized: email.trim().toLowerCase()
    }).select("+passwordHash");

    const passwordMatches = user
      ? await argon2.verify(user.passwordHash, password)
      : false;

    if (!user || !passwordMatches || user.status !== "ACTIVE") {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    req.session.userId = user._id.toString();
    req.session.authVersion = user.authVersion;

    await new Promise((resolve, reject) => {
      req.session.save((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    res.set("Cache-Control", "no-store");

    return res.json({
      message: "Login successful",
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.emailNormalized
      }
    });
  } catch (error) {
    console.error("Login failed:", error.name);

    return res.status(500).json({
      message: "Unable to log in. Please try again."
    });
  }
});

authRouter.get("/me", requireAuth, async (req, res) => {
  try {
    const memberships = await Membership.find({
      userId: req.user._id,
      status: "ACTIVE"
    })
      .select("_id facilityId roles")
      .populate({
        path: "facilityId",
        model: Facility,
        match: { status: "ACTIVE" },
        select: "_id name timeZone"
      });

    const permittedMemberships = memberships
      .filter((membership) => membership.facilityId !== null)
      .map((membership) => ({
        id: membership._id.toString(),
        roles: membership.roles,
        facility: {
          id: membership.facilityId._id.toString(),
          name: membership.facilityId.name,
          timeZone: membership.facilityId.timeZone
        }
      }));

    return res.json({
      user: {
        id: req.user._id.toString(),
        name: req.user.name,
        email: req.user.emailNormalized
      },
      memberships: permittedMemberships
    });
  } catch (error) {
    console.error("Membership lookup failed:", error.name);

    return res.status(500).json({
      message: "Unable to load memberships."
    });
  }
});

authRouter.post("/logout", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => {
        if (error) return reject(error);
        resolve();
      });
    });

    res.clearCookie("rhc.sid", {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production"
    });

    return res.status(200).json({
      message: "Logged out successfully."
    });
  } catch (error) {
    console.error("Logout failed:", error.name);

    return res.status(500).json({
      message: "Unable to log out. Please try again."
    });
  }
});