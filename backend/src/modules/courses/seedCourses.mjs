
import dotenv from "dotenv";
import mongoose from "mongoose";

import connectDB from "../../config/db.js";
import Course from "./courseModel.mjs";

dotenv.config();

const demoCourses = [
  {
    courseName: "B.E. Computer Science and Engineering",
    courseCode: "BE-CSE",
    category: "Engineering",
    duration: 4,
    description: "Computer Science and Engineering",
  },
  {
    courseName: "B.E. Artificial Intelligence and Data Science",
    courseCode: "BE-AIDS",
    category: "Engineering",
    duration: 4,
    description: "Artificial Intelligence and Data Science",
  },
  {
    courseName: "B.E. Electronics and Communication Engineering",
    courseCode: "BE-ECE",
    category: "Engineering",
    duration: 4,
    description: "Electronics and Communication Engineering",
  },
  {
    courseName: "B.Sc. Computer Science",
    courseCode: "BSC-CS",
    category: "Arts & Science",
    duration: 3,
    description: "Computer Science",
  },
  {
    courseName: "B.Com. Computer Applications",
    courseCode: "BCOM-CA",
    category: "Arts & Science",
    duration: 3,
    description: "Commerce and Computer Applications",
  },
  {
    courseName: "Bachelor of Computer Applications",
    courseCode: "BCA",
    category: "Arts & Science",
    duration: 3,
    description: "Computer Applications",
  },
];

async function seedCourses() {
  try {
    await connectDB();

    const admin = await mongoose.connection
      .collection("users")
      .findOne({
        role: "superAdmin",
        status: "active",
      });

    if (!admin) {
      throw new Error("Active Super Admin not found");
    }

    let inserted = 0;

    for (const courseData of demoCourses) {
      const result = await Course.updateOne(
        {
          courseName: courseData.courseName,
          category: courseData.category,
        },
        {
          $setOnInsert: {
            ...courseData,
            status: "active",
            createdBy: admin._id,
          },
        },
        { upsert: true }
      );

      if (result.upsertedCount === 1) {
        inserted++;
      }
    }

    console.log(`Demo Courses inserted: ${inserted}`);
    console.log("Course seeding completed.");
  } catch (error) {
    console.error("Course seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedCourses();
