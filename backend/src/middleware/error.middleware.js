export const notFoundHandler = (req, res) => {
    res.status(404).json({ success: false, message: "Route not found" });
};

// Express identifies error handlers by their four arguments.
export const errorHandler = (error, req, res, next) => {
    if (res.headersSent) return next(error);

    const status = error.status >= 400 && error.status < 500 ? error.status : 500;

    if (status === 500) {
        console.error(`${req.method} ${req.path} failed:`, error);
    }

    const messages = {
        "entity.parse.failed": "Request body is not valid JSON",
        "entity.too.large": "Request body is too large",
    };

    const message =
        messages[error.type] ||
        (status < 500 && error.expose && error.message) ||
        "Internal server error";

    return res.status(status).json({ success: false, message });
};
