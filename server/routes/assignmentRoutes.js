import { Router } from "express";
import {
  listAssignments,
  getAssignment,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  downloadAttachment,
} from "../controllers/assignmentController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { assignmentUpload, verifyUpload } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { createAssignmentRules, updateAssignmentRules } from "../validators/assignmentValidators.js";

const router = Router();

router.use(protect);

router.get("/", listAssignments);
router.get("/:id", getAssignment);
router.get("/:id/attachment", downloadAttachment);

router.post("/", authorize("teacher"), assignmentUpload, verifyUpload, createAssignmentRules, validate, createAssignment);
router.put("/:id", authorize("teacher", "admin"), assignmentUpload, verifyUpload, updateAssignmentRules, validate, updateAssignment);
router.delete("/:id", authorize("teacher", "admin"), deleteAssignment);

export default router;