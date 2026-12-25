import { body } from "express-validator";

const isCalendarDate = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(value)) {
        return false;
    }

    const day = new Date(`${value.slice(0, 10)}T00:00:00Z`);

    // Rolled-over dates such as 2026-02-31 do not survive the round trip.
    return (
        !Number.isNaN(Date.parse(value)) &&
        !Number.isNaN(day.getTime()) &&
        day.toISOString().startsWith(value.slice(0, 10))
    );
};

export const dateField = (name, label) =>
    body(name)
        .optional({ values: "null" })
        .custom(isCalendarDate)
        .withMessage(`${label} must be a valid ISO 8601 date or null`);
