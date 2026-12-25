import { changePassword, updateProfile } from "../services/auth.service.js";
import { setAuthCookie } from "../utils/jwt.js";

export const profileController = async (req, res) => {
  try {
    const user = req.user;
    return res.status(200).json({ success: true, user });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

export const updateProfileController = async (req, res) => {
  const user = await updateProfile({
    userId: req.user.id,
    name: req.body.name,
  });

  return res
    .status(200)
    .json({ success: true, message: "Profile updated successfully", user });
};

export const changePasswordController = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.id;

  const tokenVersion = await changePassword({
    userId,
    currentPassword,
    newPassword,
  });

  // Keep this session signed in while all the others end.
  setAuthCookie(res, { userId, tokenVersion });

  return res
    .status(200)
    .json({ success: true, message: "Password changed successfully" });
};
