import jwt from "jsonwebtoken";
import env from "../config/env.js";

const ALGORITHM = "HS256";

const cookieOptions = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax",
  path: "/",
};

export const generateToken = ({ userId, tokenVersion }) => {
  return jwt.sign(
    {
      userId,
      tokenVersion,
    },
    env.jwtSecret,
    {
      algorithm: ALGORITHM,
      expiresIn: env.jwtExpiresIn,
    },
  );
};

export const verifyToken = (token) =>
  jwt.verify(token, env.jwtSecret, { algorithms: [ALGORITHM] });

export const setAuthCookie = (res, session) => {
  const token = generateToken(session);
  const { exp } = jwt.decode(token);

  // The cookie always expires together with the token it carries.
  res.cookie("token", token, {
    ...cookieOptions,
    expires: new Date(exp * 1000),
  });
};

export const clearAuthCookie = (res) => {
  res.clearCookie("token", cookieOptions);
};
