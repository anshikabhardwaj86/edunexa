import { Router } from "express";
import {
  submitAssignment,
  getMySubmission,
  getAssignmentSubmissions,
  downloadSubmissionFile,
  gradeSubmission,
} from "../controllers/submissionController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { submissionUpload, verifyUpload } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { submitRules, gradeRules } from "../validators/submissionValidators.js";

const router = Router();

router.use(protect);

router.post("/", authorize("student"), submissionUpload, verifyUpload, submitRules, validate, submitAssignment);
router.get("/mine/:assignmentId", authorize("student"), getMySubmission);
router.get("/:assignmentId", authorize("teacher", "admin"), getAssignmentSubmissions);
router.get("/:id/file", downloadSubmissionFile);
router.put("/:id/grade", authorize("teacher", "admin"), gradeRules, validate, gradeSubmission);

export default router;