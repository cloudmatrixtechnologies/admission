import { loginController } from "./loginController.mjs";

export async function superAdminLoginController(req, res, next) {
  return loginController(req, res, next, "superAdmin");
}