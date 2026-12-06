import { User } from "../models/User.js";

export async function requireAuth(req, res, next) {
  res.set("Cache-Control", "no-store");

  try {
    if (!req.session?.userId) {
      return res.status(401).json({
        message: "Not signed in."
      });
    }

    const user = await User.findById(req.session.userId)
      .select("_id name emailNormalized status authVersion");

    if (
      !user ||
      user.status !== "ACTIVE" ||
      user.authVersion !== req.session.authVersion
    ) {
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

      return res.status(401).json({
        message: "Session is no longer valid. Please log in again."
      });
    }

    req.user = user;
  } catch (error) {
    console.error("Authentication check failed:", error.name);

    return res.status(500).json({
      message: "Unable to check session."
    });
  }

  return next();
}