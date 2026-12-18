
import Family from "./familyModel.mjs";
import Student from "../students/studentModel.mjs";
import User from "../users/userModel.mjs";

export async function getFamilyDetails(studentId) {
  return Family.findOne({ student: studentId }).lean();
}

export async function upsertFamilyDetails(studentId, data) {
  // Find which Parent account and relationship belong to this Student.
  const student = await Student.findById(studentId)
    .select("parentUser parentRelationship")
    .lean();

  if (!student) {
    throw new Error("STUDENT_NOT_FOUND");
  }

  let parentMobileNumber = null;
  const parentRelationship = student.parentRelationship;

  // Get the current Parent login mobile number.
  if (
    ["father", "mother", "guardian"].includes(parentRelationship)
  ) {
    const parent = await User.findById(student.parentUser)
      .select("mobileNumber")
      .lean();

    if (!parent?.mobileNumber) {
      throw new Error("PARENT_MOBILE_NUMBER_NOT_FOUND");
    }

    parentMobileNumber = parent.mobileNumber;
  }

  const updateData = {};

  for (const [key, value] of Object.entries(data)) {
    // Preserve existing fields when only some parent/guardian
    // details are being updated.
    if (
      ["father", "mother", "guardian"].includes(key) &&
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      for (const [nestedKey, nestedValue] of Object.entries(value)) {
        updateData[`${key}.${nestedKey}`] = nestedValue;
      }
    } else {
      updateData[key] = value;
    }
  }

  // Always synchronize the Parent login number with the
  // matching Father, Mother, or Guardian mobile field.
  if (parentMobileNumber && parentRelationship) {
    const mobileField = `${parentRelationship}.mobileNumber`;

    // If guardian:null was submitted, do not delete the guardian
    // details because the Parent is registered as the guardian.
    if (
      parentRelationship === "guardian" &&
      data.guardian === null
    ) {
      delete updateData.guardian;

      // Preserve existing guardian details when available.
      const existingFamily = await Family.findOne({
        student: studentId,
      })
        .select("guardian")
        .lean();

      updateData.guardian = {
        ...(existingFamily?.guardian || {}),
        mobileNumber: parentMobileNumber,
      };
    } else {
      updateData[mobileField] = parentMobileNumber;
    }
  }

  const family = await Family.findOneAndUpdate(
    { student: studentId },
    {
      $set: updateData,
      $setOnInsert: { student: studentId },
    },
    {
      returnDocument: "after",
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return family;
}
