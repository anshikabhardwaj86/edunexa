import Enrollment from "../models/Enrollment.js";
import Notification from "../models/Notification.js";

// Sends one notification to each user in the list.
export const notifyUsers = async (userIds, { type, title, message = "", link = "" }) => {
  try {
    const ids = [...new Set(userIds.filter(Boolean).map(String))];
    if (ids.length === 0) return;

    await Notification.insertMany(
      ids.map((user) => ({
        user,
        type,
        title: String(title).slice(0, 120),
        message: String(message).slice(0, 300),
        link,
      }))
    );
  } catch (err) {
    console.error("Could not create notifications:", err.message);
  }
};

// Sends a notification to every student enrolled in a course.
export const notifyCourseStudents = async (courseId, payload) => {
  try {
    const students = await Enrollment.distinct("student", { course: courseId });
    await notifyUsers(students, payload);
  } catch (err) {
    console.error("Could not notify course students:", err.message);
  }
};