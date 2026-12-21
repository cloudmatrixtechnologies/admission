
import Family from "./familyModel.mjs";
import Student from "../students/studentModel.mjs";
import User from "../users/userModel.mjs";

export async function getFamilyDetails(studentId) {
  // Find the Parent account that owns this Student profile.
  const student = await Student.findById(studentId)
    .select("parentUser")
    .lean();

  if (!student) {
    throw new Error("STUDENT_NOT_FOUND");
  }

  // Every Student belonging to this Parent shares one Family record.
  return Family.findOne({
    parentUser: student.parentUser,
  }).lean();
}

export async function upsertFamilyDetails(studentId, data) {
  // Find the Parent account and relationship for this Student.
  const student = await Student.findById(studentId)
    .select("parentUser")
    .lean();

  if (!student) {
    throw new Error("STUDENT_NOT_FOUND");
  }

  const parentUser = student.parentUser;

  // Get every Student profile belonging to this Parent.
  // Each Student may have its own parentRelationship.
  const parentStudents = await Student.find({ parentUser })
    .select("parentRelationship")
    .lean();

  const parentRelationships = [
    ...new Set(
      parentStudents
        .map((item) => item.parentRelationship)
        .filter((relationship) =>
          ["father", "mother", "guardian"].includes(relationship)
        )
    ),
  ];

  let parentMobileNumber = null;

  // Get the current Parent login mobile number.
  if (parentRelationships.length > 0) {
    const parent = await User.findById(parentUser)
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

  // Synchronize the Parent login number with every relationship
  // role used by the Parent's Student profiles.
  if (parentMobileNumber) {
    for (const relationship of parentRelationships) {
      const mobileField = `${relationship}.mobileNumber`;

      // If guardian:null was submitted and at least one Student
      // identifies this Parent as guardian, preserve guardian details.
      if (
        relationship === "guardian" &&
        data.guardian === null
      ) {
        delete updateData.guardian;

        const existingFamily = await Family.findOne({ parentUser })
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
  }

  // Create or update the single shared Family record for this Parent.
  const family = await Family.findOneAndUpdate(
    { parentUser },
    {
      $set: updateData,
      $setOnInsert: { parentUser },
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
