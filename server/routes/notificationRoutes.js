import { Router } from "express";
import {
  listNotifications,
  getUnreadCount,
  markAllRead,
  markRead,
  deleteNotification,
} from "../controllers/notificationController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect); // every role has its own notifications

router.get("/", listNotifications);
router.get("/unread-count", getUnreadCount);
router.put("/read-all", markAllRead);
router.put("/:id/read", markRead);
router.delete("/:id", deleteNotification);

export default router;