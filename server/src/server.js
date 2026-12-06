import { StaffCall } from "./models/staffcall.js";
import { facilitiesRouter } from "./routes/facilities.js";
import { authRouter } from "./routes/auth.js";
import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import session from "express-session";
import MongoStore from "connect-mongo";
import { connectDatabase } from "./config/database.js";

const app = express();
const port = Number(process.env.PORT || 4000);

app.use(express.json());

async function startServer() {
  try {
    if (!process.env.SESSION_SECRET) {
      throw new Error("SESSION_SECRET is missing");
    }

    await connectDatabase();
    await StaffCall.createIndexes();

    const sessionStore = MongoStore.create({
      client: mongoose.connection.getClient(),
      dbName: mongoose.connection.name,
      collectionName: "sessions"
    });

    sessionStore.on("error", (error) => {
      console.error("Session store error:", error.message);
    });

    app.use(
      session({
        name: "rhc.sid",
        secret: process.env.SESSION_SECRET,
        store: sessionStore,
        resave: false,
        saveUninitialized: false,
        cookie: {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          maxAge: 8 * 60 * 60 * 1000
        }
      })
    );

    app.use("/api/auth", authRouter);
    app.use("/api/facilities", facilitiesRouter);

    app.get("/api/health", (req, res) => {
      res.json({
        status: "ok",
        message: "RHC backend is running"
      });
    });


    app.listen(port, "127.0.0.1", () => {
      console.log(`RHC server: http://127.0.0.1:${port}`);
    });
  } catch (error) {
    console.error("Startup failed:", error.name, error.message);
    process.exit(1);
  }
}

startServer()