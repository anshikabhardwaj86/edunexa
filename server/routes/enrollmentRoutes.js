import { Router } from "express";
import {
  enroll,
  getMyCourses,
  unenroll,
  getProgress,
  updateProgress,
  getCourseEnrollments,
  listEnrollments,
  removeEnrollment,
} from "../controllers/enrollmentController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { enrollRules, progressRules } from "../validators/enrollmentValidators.js";

const router = Router();

router.use(protect);

// Students
router.post("/", authorize("student"), enrollRules, validate, enroll);
router.get("/my-courses", authorize("student"), getMyCourses);
router.delete("/course/:courseId", authorize("student"), unenroll);
router.get("/course/:courseId/progress", authorize("student"), getProgress);
router.put("/course/:courseId/progress", authorize("student"), progressRules, validate, updateProgress);

// A course's teacher (own courses only) and admins: who is enrolled
router.get("/course/:courseId", authorize("teacher", "admin"), getCourseEnrollments);

// Admin: all enrollments
router.get("/", authorize("admin"), listEnrollments);
router.delete("/:id", authorize("admin"), removeEnrollment);

export default router;