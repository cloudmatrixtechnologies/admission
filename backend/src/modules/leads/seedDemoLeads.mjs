
import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "../../config/db.js";
import Lead from "./leadModel.mjs";

dotenv.config();

async function seedDemoLeads() {
  try {
    await connectDB();

    const db = mongoose.connection;

    const admin = await db.collection("users").findOne({
      role: "superAdmin",
      status: "active",
    });

    if (!admin) {
      throw new Error("Active Super Admin not found");
    }

    const students = await db
      .collection("students")
      .find({ status: "active" })
      .sort({ createdAt: 1 })
      .limit(5)
      .toArray();

    const colleges = await db
      .collection("colleges")
      .find({ status: "active" })
      .toArray();

    const courses = await db
      .collection("courses")
      .find({ status: "active" })
      .toArray();

    if (students.length === 0) {
      throw new Error("No active students found");
    }

    if (colleges.length === 0) {
      throw new Error("No active colleges found");
    }

    if (courses.length === 0) {
      throw new Error("No active courses found");
    }

    let inserted = 0;

    for (let i = 0; i < students.length; i++) {
      const student = students[i];

      const existingLead = await Lead.findOne({
        student: student._id,
        createdBy: admin._id,
        "history.action": "Demo lead seed",
      });

      if (existingLead) {
        continue;
      }

      await Lead.create({
        student: student._id,
        interestedColleges: [
          colleges[i % colleges.length]._id,
        ],
        interestedCourses: [
          courses[i % courses.length]._id,
        ],
        source: "other",
        status: "new",
        callStatus: "not_called",
        createdBy: admin._id,
        history: [
          {
            action: "Demo lead seed",
            remarks: "Demo lead created for testing.",
            performedBy: admin._id,
            performedByType: "user",
          },
        ],
      });

      inserted++;
    }

    console.log(`Demo Leads inserted: ${inserted}`);
    console.log(`Total active students checked: ${students.length}`);
    console.log("Demo Lead seeding completed.");
  } catch (error) {
    console.error("Demo Lead seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedDemoLeads();
