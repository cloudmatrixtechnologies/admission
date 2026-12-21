import { z } from "zod";

const updateAdminStatusSchema = z.strictObject({
  status: z.enum(["active", "blocked"]),
});

export default updateAdminStatusSchema;