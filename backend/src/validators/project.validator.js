import { body } from "express-validator";
import { dateField } from "./common.validator.js";

const planningFields = [
    body("status")
        .optional()
        .isIn(["PLANNING", "ACTIVE", "ON_HOLD", "COMPLETED", "ARCHIVED"])
        .withMessage("Invalid project status"),

    body("priority")
        .optional()
        .isIn(["LOW", "MEDIUM", "HIGH", "URGENT"])
        .withMessage("Invalid project priority"),

    dateField("startDate", "Start date"),
    dateField("dueDate", "Due date"),
];

export const createProjectValidator = [
    body("name")
        .isString()
        .withMessage("Project name is required")
        .bail()
        .trim()
        .notEmpty()
        .withMessage("Project name is required")
        .isLength({ min: 3, max: 100 })
        .withMessage("Project name must be between 3 and 100 characters"),

    body("description")
        .optional({ values: "null" })
        .isString()
        .withMessage("Project description must be a string")
        .bail()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Project description cannot exceed 500 characters"),

    ...planningFields,
];

export const updateProjectValidator = [
    body("name")
        .optional()
        .isString()
        .withMessage("Project name must be a string")
        .bail()
        .trim()
        .isLength({ min: 3, max: 100 })
        .withMessage("Project name must be between 3 and 100 characters"),

    body("description")
        .optional({ values: "null" })
        .isString()
        .withMessage("Project description must be a string")
        .bail()
        .trim()
        .isLength({ max: 500 })
        .withMessage("Project description cannot exceed 500 characters"),

    ...planningFields,
];
