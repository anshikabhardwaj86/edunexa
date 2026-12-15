import Enrollment from "../models/Enrollment.js";

// Works with a populated or an unpopulated course.teacher
const isCourseOwner = (course, user) =>
  String(course.teacher?._id || course.teacher) === String(user._id);

// Admins, the course's teacher, and students enrolled in the course.
export const canAccessMaterials = async (course, user) => {
  if (user.role === "admin" || isCourseOwner(course, user)) return true;
  if (user.role === "student") {
    return Boolean(await Enrollment.exists({ student: user._id, course: course._id }));
  }
  return false;
};