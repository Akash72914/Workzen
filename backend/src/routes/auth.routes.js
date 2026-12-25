import express from "express";
import {
  changePasswordValidator,
  loginValidator,
  registerValidator,
  updateProfileValidator,
} from "../validators/auth.validator.js";
import { validateRequest } from "../middleware/validate.middleware.js";
import { registerController } from "../controllers/register.controller.js";
import { loginController } from "../controllers/login.controller.js";
import { authUser } from "../middleware/auth.middleware.js";
import {
  createAuthLimiter,
  registerLimiter,
} from "../middleware/rateLimit.middleware.js";
import {
  changePasswordController,
  profileController,
  updateProfileController,
} from "../controllers/profile.controller.js";
import { logoutController } from "../controllers/logout.controller.js";

const authRouter = express.Router();

authRouter.post(
  "/register",
  registerLimiter,
  registerValidator,
  validateRequest,
  registerController,
);
authRouter.post(
  "/login",
  createAuthLimiter(),
  loginValidator,
  validateRequest,
  loginController,
);
authRouter.get("/profile", authUser, profileController);
authRouter.patch(
  "/profile",
  authUser,
  updateProfileValidator,
  validateRequest,
  updateProfileController,
);
authRouter.patch(
  "/password",
  createAuthLimiter(),
  authUser,
  changePasswordValidator,
  validateRequest,
  changePasswordController,
);
// No authentication here: an expired session must still be able to clear its cookie.
authRouter.post("/logout", logoutController);

export default authRouter;
