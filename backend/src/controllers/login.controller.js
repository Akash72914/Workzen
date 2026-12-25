import { loginUser } from "../services/auth.service.js";
import { setAuthCookie } from "../utils/jwt.js";

export const loginController = async (req, res) => {
  try {
    const { email, password } = req.body;

    const { user, tokenVersion } = await loginUser({
      email,
      password,
    });

    setAuthCookie(res, { userId: user.id, tokenVersion });

    return res
      .status(200)
      .json({ success: true, message: "Login successful", user });
  } catch (error) {
    if (error.message === "Invalid email or password.") {
      return res.status(401).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Login error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};
