import mongoose from "mongoose";

export const NOTIFICATION_TYPES = [
  "welcome",
  "assignment",
  "quiz",
  "material",
  "enrollment",
  "submission",
  "grade",
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // who receives it
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    message: { type: String, trim: true, maxlength: 300, default: "" },
    link: { type: String, trim: true, maxlength: 200, default: "" }, // page to open, e.g. /student/assignments/123
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Fast lookup of a user's newest notifications
notificationSchema.index({ user: 1, createdAt: -1 });

// MongoDB deletes notifications automatically after 60 days
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 60 });

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;