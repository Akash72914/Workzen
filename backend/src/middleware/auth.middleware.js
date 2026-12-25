import jwt from "jsonwebtoken";
import prisma from "../config/prisma.js";
import { verifyToken } from "../utils/jwt.js";

export const authUser = async (req, res, next) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }

    const { userId, tokenVersion = 0 } = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        tokenVersion: true,
      },
    });

    // The version changes with the password, which ends every older session.
    if (!user || user.tokenVersion !== tokenVersion) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication failed" });
    }

    const { tokenVersion: _tokenVersion, ...safeUser } = user;

    req.user = safeUser;

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication failed" });
    }

    // A database outage must not look like an expired session.
    next(error);
  }
};
