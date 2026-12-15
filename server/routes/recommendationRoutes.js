import { Router } from "express";
import { getRecommendationList, updatePreferences } from "../controllers/insightsController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { preferenceRules } from "../validators/recommendationValidators.js";

const router = Router();

router.use(protect, authorize("student"));

router.get("/", getRecommendationList);
router.put("/preferences", preferenceRules, validate, updatePreferences);

export default router;