import Course from "../models/Course.js";
import ApiError from "../utils/ApiError.js";

// Loads the course from :id. Only its teacher or an admin may continue.
export const loadManagedCourse = async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, "Course not found.");

  const isOwner = String(course.teacher) === String(req.user._id);
  if (req.user.role !== "admin" && !isOwner) {
    throw new ApiError(403, "You can only manage your own courses.");
  }

  req.course = course;
  next();
};