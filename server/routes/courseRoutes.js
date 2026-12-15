import { Router } from "express";
import {
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
} from "../controllers/courseController.js";
import { addMaterial, deleteMaterial, getMaterialFile } from "../controllers/materialController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { loadManagedCourse } from "../middleware/courseAccess.js";
import { thumbnailUpload, materialUpload, verifyUpload } from "../middleware/upload.js";
import { validate } from "../middleware/validate.js";
import { createCourseRules, updateCourseRules } from "../validators/courseValidators.js";
import { addMaterialRules } from "../validators/materialValidators.js";

const router = Router();

router.use(protect);

router.get("/", listCourses);
router.get("/:id", getCourse);

// Order matters: log in, then role, then the upload is read, checked, validated.
router.post("/", authorize("teacher"), thumbnailUpload, verifyUpload, createCourseRules, validate, createCourse);
router.put("/:id", authorize("teacher", "admin"), thumbnailUpload, verifyUpload, updateCourseRules, validate, updateCourse);
router.delete("/:id", authorize("teacher", "admin"), deleteCourse);

// Course materials. Ownership is checked BEFORE any file is accepted.
router.post(
  "/:id/materials",
  authorize("teacher", "admin"),
  loadManagedCourse,
  materialUpload,
  verifyUpload,
  addMaterialRules,
  validate,
  addMaterial
);
router.delete("/:id/materials/:materialId", authorize("teacher", "admin"), loadManagedCourse, deleteMaterial);
router.get("/:id/materials/:materialId/file", getMaterialFile);

export default router;