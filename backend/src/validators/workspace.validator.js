import { body, query } from "express-validator";
import { TASK_PRIORITIES, TASK_SORTS, TASK_STATUSES } from "./task.validator.js";

const descriptionField = body("description")
    .optional({ values: "null" })
    .isString()
    .withMessage("Workspace description must be a string")
    .trim()
    .isLength({ max: 500 })
    .withMessage("Workspace description cannot exceed 500 characters");

const nameField = (chain) =>
    chain
        .isString()
        .withMessage("Workspace name is required")
        .bail()
        .trim()
        .isLength({ min: 2, max: 100 })
        .withMessage("Workspace name must be between 2 and 100 characters");

export const createWorkspaceValidator = [nameField(body("name")), descriptionField];

export const updateWorkspaceValidator = [
    nameField(body("name").optional()),
    descriptionField,
];

export const transferOwnershipValidator = [
    body("userId")
        .trim()
        .notEmpty()
        .withMessage("User ID is required")
        .isUUID()
        .withMessage("Invalid user ID"),
];

const dateQuery = (name) =>
    query(name)
        .optional()
        .isISO8601({ strict: true })
        .withMessage(`${name} must be a valid ISO 8601 date`)
        .isLength({ min: 10, max: 10 })
        .withMessage(`${name} must use the YYYY-MM-DD format`);

const pageQuery = [
    query("page").optional().isInt({ min: 1, max: 100000 }).toInt(),
    query("limit").optional().isInt({ min: 1, max: 200 }).toInt(),
];

export const paginationValidator = pageQuery;

export const dashboardValidator = [dateQuery("today")];

export const searchValidator = [
    query("q")
        .isString()
        .withMessage("Search text is required")
        .bail()
        .trim()
        .isLength({ min: 1, max: 100 })
        .withMessage("Search text must be between 1 and 100 characters"),
];

export const workspaceTasksValidator = [
    ...pageQuery,
    dateQuery("dueFrom"),
    dateQuery("dueTo"),
    query("assignee").optional().isIn(["me"]).withMessage("Invalid assignee filter"),
    query("status").optional().isIn(TASK_STATUSES).withMessage("Invalid task status"),
    query("priority")
        .optional()
        .isIn(TASK_PRIORITIES)
        .withMessage("Invalid task priority"),
    query("sort").optional().isIn(TASK_SORTS).withMessage("Invalid sort order"),
    query("search")
        .optional()
        .isString()
        .withMessage("Search text must be a string")
        .bail()
        .trim()
        .isLength({ max: 100 })
        .withMessage("Search text cannot exceed 100 characters"),
];
