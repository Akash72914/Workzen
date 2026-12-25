import { body } from "express-validator";

const nameField = body("name")
  .isString()
  .withMessage("Name is required")
  .bail()
  .trim()
  .notEmpty()
  .withMessage("Name is required")
  .isLength({ max: 100 })
  .withMessage("Name cannot exceed 100 characters");

const newPasswordField = (field) =>
  body(field)
    .isString()
    .withMessage("Password must be a string")
    .bail()
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters long")
    // bcrypt ignores everything after 72 bytes.
    .custom((value) => Buffer.byteLength(value) <= 72)
    .withMessage("Password cannot exceed 72 bytes");

export const registerValidator = [
  nameField,

  body("email")
    .isString()
    .withMessage("Please provide a valid email")
    .bail()
    .trim()
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),

  newPasswordField("password"),
];

export const loginValidator = [
  body("email")
    .isString()
    .withMessage("Email is required")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("Email is required")
    .isEmail()
    .withMessage("Please provide a valid email")
    .normalizeEmail(),

  body("password")
    .isString()
    .withMessage("Password is required")
    .notEmpty()
    .withMessage("Password is required"),
];

export const updateProfileValidator = [nameField];

export const changePasswordValidator = [
  body("currentPassword")
    .isString()
    .withMessage("Current password is required")
    .notEmpty()
    .withMessage("Current password is required"),

  newPasswordField("newPassword"),
];
