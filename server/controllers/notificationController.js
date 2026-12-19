import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";

const formatNotification = (n) => ({
  id: n._id,
  type: n.type,
  title: n.title,
  message: n.message,
  link: n.link,
  isRead: n.isRead,
  createdAt: n.createdAt,
});

// GET /api/notifications?page=&limit=
export const listNotifications = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 15, 1), 50);
  const filter = { user: req.user._id }; // always only the logged-in user's own

  const [items, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);

  res.json({
    success: true,
    notifications: items.map(formatNotification),
    unreadCount,
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
  });
};

// GET /api/notifications/unread-count  (cheap, used for the bell badge)
export const getUnreadCount = async (req, res) => {
  const unreadCount = await Notification.countDocuments({ user: req.user._id, isRead: false });
  res.json({ success: true, unreadCount });
};

// PUT /api/notifications/read-all
export const markAllRead = async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, message: "All notifications marked as read." });
};

// PUT /api/notifications/:id/read
export const markRead = async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id }, // can only touch your own
    { isRead: true },
    { new: true }
  );
  if (!notification) throw new ApiError(404, "Notification not found.");

  res.json({ success: true, notification: formatNotification(notification) });
};

// DELETE /api/notifications/:id
export const deleteNotification = async (req, res) => {
  const result = await Notification.deleteOne({ _id: req.params.id, user: req.user._id });
  if (result.deletedCount === 0) throw new ApiError(404, "Notification not found.");

  res.json({ success: true, message: "Notification deleted." });
};