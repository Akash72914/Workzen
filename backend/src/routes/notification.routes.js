import express from "express";
import { authUser } from "../middleware/auth.middleware.js";
import { validateIdParams } from "../middleware/validate.middleware.js";
import {
    getUnreadNotificationCountController,
    markAllNotificationsAsReadController,
    markNotificationAsReadController,
    notificationsController,
} from "../controllers/notification.controller.js";

const notificationRouter = express.Router();

validateIdParams(notificationRouter, "notificationId");

notificationRouter.get("/", authUser, notificationsController);

notificationRouter.patch(
    "/read-all",
    authUser,
    markAllNotificationsAsReadController,
);

notificationRouter.patch(
    "/:notificationId/read",
    authUser,
    markNotificationAsReadController,
);

notificationRouter.get(
    "/unread-count",
    authUser,
    getUnreadNotificationCountController,
);

export default notificationRouter;
