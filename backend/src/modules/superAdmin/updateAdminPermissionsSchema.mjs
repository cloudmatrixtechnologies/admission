import { z } from "zod";

const updateAdminPermissionsSchema = z.strictObject({
  permissions: z
    .strictObject({
      viewAllLeads: z.boolean().optional(),
      viewAssignedLeads: z.boolean().optional(),
      updateLeads: z.boolean().optional(),
      acceptCollegeLeads: z.boolean().optional(),
      acceptConsultationLeads: z.boolean().optional(),
      viewStudents: z.boolean().optional(),
      viewCertificates: z.boolean().optional(),
      manageFollowUps: z.boolean().optional(),
    })
    .refine(
      (permissions) => Object.keys(permissions).length > 0,
      {
        message: "At least one permission is required.",
      }
    ),
});

export default updateAdminPermissionsSchema;