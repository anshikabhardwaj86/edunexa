import { Router } from "express";
import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../controllers/categoryController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { createCategoryRules, updateCategoryRules } from "../validators/categoryValidators.js";

const router = Router();

router.get("/", listCategories); // public: needed for the course browser later

router.post("/", protect, authorize("admin"), createCategoryRules, validate, createCategory);
router.put("/:id", protect, authorize("admin"), updateCategoryRules, validate, updateCategory);
router.delete("/:id", protect, authorize("admin"), deleteCategory);

export default router;