import { clearAuthCookie } from "../utils/jwt.js";

export const logoutController = async (req, res) => {
  clearAuthCookie(res);

  return res
    .status(200)
    .json({ success: true, message: "Logout successfully" });
};
