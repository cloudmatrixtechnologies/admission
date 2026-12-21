
import mongoose from "mongoose";
import dotenv from "dotenv";

import connectDB from "../src/config/db.js";
import Student from "../src/modules/students/studentModel.mjs";

dotenv.config();

const demoStudentEmails = [
  "arunkumar2005@gmail.com",
  "vigneshr2005@gmail.com",
  "kavyam2005@gmail.com",
  "divyas@gmail.com",
];

async function checkDemoStudents() {
  try {
    await connectDB();

    const existingStudents = await Student.find({
      email: { $in: demoStudentEmails },
    })
      .select("studentId fullName email parentUser")
      .lean();

    console.log("Existing demo students:", existingStudents.length);
    console.log(existingStudents);

    const missingEmails = demoStudentEmails.filter(
      (email) =>
        !existingStudents.some(
          (student) => student.email === email
        )
    );

    console.log("Students not found:", missingEmails);

  } catch (error) {
    console.error("Demo student check failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

checkDemoStudents();
