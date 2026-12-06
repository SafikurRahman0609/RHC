import "dotenv/config";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import { User } from "../src/models/User.js";
import { Facility } from "../src/models/facility.js";
import { Membership } from "../src/models/membership.js";

const base = "http://127.0.0.1:4000/api";

async function testFacilityAccess() {
  let facility;
  let membership;
  let cookie;

  async function check(label, expectedStatus) {
    const response = await fetch(
      `${base}/facilities/${facility._id}`,
      { headers: { Cookie: cookie } }
    );

    const body = await response.text();

    console.log(`${label}: ${response.status}`);
    console.log(body);

    assert.equal(
      response.status,
      expectedStatus,
      `${label}: expected ${expectedStatus}, got ${response.status}`
    );
  }

  try {
    if (!process.env.SEED_USER_PASSWORD) {
      throw new Error("SEED_USER_PASSWORD is missing");
    }

    await connectDatabase();
    await Facility.init();
    await Membership.init();

    const user = await User.findOne({
      emailNormalized: "test.user@example.com",
      status: "ACTIVE"
    });

    assert.ok(user, "An active test user is required.");

    // Create a separate facility for this test run.
    facility = await Facility.create({
      name: `Access Test ${new mongoose.Types.ObjectId()}`,
      timeZone: "Asia/Kolkata"
    });

    const login = await fetch(`${base}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: user.emailNormalized,
        password: process.env.SEED_USER_PASSWORD
      })
    });

    assert.equal(login.status, 200, "Test login failed.");

    const setCookie = login.headers.getSetCookie()
      .find((value) => value.startsWith("rhc.sid="));

    assert.ok(setCookie, "Login did not return a session cookie.");
    cookie = setCookie.split(";")[0];

    await check("Existing facility without membership", 403);

    membership = await Membership.create({
      userId: user._id,
      facilityId: facility._id,
      roles: ["DOCTOR"]
    });

    await check("Active membership", 200);

    membership.status = "REVOKED";
    await membership.save();

    await check("Revoked membership, same session", 403);

    membership.status = "ACTIVE";
    await membership.save();

    await check("Restored membership, same session", 200);

    facility.status = "SUSPENDED";
    await facility.save();

    await check("Suspended facility, same session", 403);

    facility.status = "ACTIVE";
    await facility.save();

    await check("Restored facility, same session", 200);

    console.log("All membership and facility-state checks passed.");
  } finally {
    // Attempt every cleanup step even if an earlier one fails.
    const cleanupSteps = [];

    if (cookie) {
      cleanupSteps.push([
        "Logout",
        async () => {
          const response = await fetch(`${base}/auth/logout`, {
            method: "POST",
            headers: { Cookie: cookie }
          });

          assert.equal(response.status, 200, "Cleanup logout failed.");
        }
      ]);
    }

    if (facility) {
      cleanupSteps.push([
        "Remove temporary memberships",
        () => Membership.deleteMany({ facilityId: facility._id })
      ]);

      cleanupSteps.push([
        "Remove temporary facility",
        () => Facility.deleteOne({ _id: facility._id })
      ]);
    }

    cleanupSteps.push([
      "Disconnect database",
      () => mongoose.disconnect()
    ]);

    for (const [label, cleanup] of cleanupSteps) {
      try {
        await cleanup();
        console.log(`${label}: done`);
      } catch (error) {
        process.exitCode = 1;
        console.error(`${label}: failed`, error.message);
      }
    }
  }
}

testFacilityAccess().catch((error) => {
  process.exitCode = 1;
  console.error("Access test failed:", error.message);
});