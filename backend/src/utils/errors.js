export class HttpError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
        this.expose = true;
    }
}

export const isUniqueViolation = (error) => error?.code === "P2002";
