import { validationResult } from "express-validator";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const validateRequest = (req, res, next) => {
  const error = validationResult(req);

  if (!error.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      // The submitted value is left out so passwords are never echoed back.
      errors: error
        .array()
        .map(({ type, msg, path, location }) => ({ type, msg, path, location })),
    });
  }

  next();
};

// Rejects malformed IDs before they reach the database.
export const validateIdParams = (router, ...names) => {
  for (const name of names) {
    router.param(name, (req, res, next, value) => {
      if (UUID_PATTERN.test(value)) return next();

      return res.status(400).json({ success: false, message: `Invalid ${name}` });
    });
  }
};
