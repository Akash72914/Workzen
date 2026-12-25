import { body } from "express-validator";
import { dateField } from "./common.validator.js";

export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "REVIEW", "DONE"];
export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"];
export const TASK_SORTS = ["dueDate", "priority", "recent"];

const labelsField = body("labels")
    .optional()
    .custom(
        (value) =>
            Array.isArray(value) &&
            value.length <= 10 &&
            value.every(
                (label) =>
                    typeof label === "string" &&
                    label.trim().length >= 1 &&
                    label.trim().length <= 30,
            ),
    )
    .withMessage("Labels must be up to 10 names of 1 to 30 characters")
    .bail()
    .customSanitizer((value) => [...new Set(value.map((label) => label.trim()))]);

export const createTaskValidator = [
    body("title")
        .isString()
        .withMessage("Task title is required")
        .bail()
        .trim()
        .notEmpty()
        .withMessage("Task title is required")
        .isLength({ min: 3, max: 150 })
        .withMessage("Task title must be between 3 and 150 characters"),

    body("description")
        .optional()
        .isString()
        .withMessage("Description must be a string")
        .trim()
        .isLength({ max: 1000 })
        .withMessage("Description cannot exceed 1000 characters"),

    body("status")
        .optional()
        .isIn(TASK_STATUSES)
        .withMessage("Invalid task status"),

    body("priority")
        .notEmpty()
        .withMessage("Task priority is required")
        .isIn(TASK_PRIORITIES)
        .withMessage("Invalid task priority"),

    body("assigneeId")
        .optional({ values: "null" })
        .isUUID()
        .withMessage("Invalid assignee ID"),

    dateField("startDate", "Start date"),
    dateField("dueDate", "Due date"),
    labelsField,
];

export const updateTaskValidator = [
    body().custom((value) => {
        if (!value || Object.keys(value).length === 0) {
            throw new Error("At least one field is required to update a task");
        }

        return true;
    }),

    body("title")
        .optional()
        .isString()
        .withMessage("Task title must be a string")
        .bail()
        .trim()
        .isLength({ min: 3, max: 150 })
        .withMessage("Task title must be between 3 and 150 characters"),

    body("description")
        .optional({ values: "undefined" })
        .custom((value) => {
            if (value === null) return true;

            if (typeof value !== "string") {
                throw new Error("Description must be a string or null");
            }

            if (value.length > 1000) {
                throw new Error("Description cannot exceed 1000 characters");
            }

            return true;
        })
        .trim(),

    body("status")
        .optional()
        .isIn(TASK_STATUSES)
        .withMessage("Invalid task status"),

    body("priority")
        .optional()
        .isIn(TASK_PRIORITIES)
        .withMessage("Invalid task priority"),

    body("assigneeId")
        .optional({ values: "undefined" })
        .custom((value) => {
            if (value === null) return true;

            if (typeof value !== "string") {
                throw new Error("Assignee ID must be a UUID or null");
            }

            return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
                value,
            );
        })
        .withMessage("Assignee ID must be a valid UUID or null"),

    dateField("startDate", "Start date"),
    dateField("dueDate", "Due date"),
    labelsField,
];
