import { HttpError } from "./errors.js";

export const toDate = (value) => (value ? new Date(value) : null);

export const assertDateOrder = (startDate, dueDate) => {
    if (startDate && dueDate && startDate > dueDate) {
        throw new HttpError(400, "Due date cannot be earlier than the start date");
    }
};
