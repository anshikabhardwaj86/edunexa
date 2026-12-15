import { Router } from "express";
import {
  listQuizzes,
  getQuiz,
  createQuiz,
  updateQuiz,
  deleteQuiz,
  startQuiz,
  submitQuiz,
  getMyResult,
  getQuizResults,
} from "../controllers/quizController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { createQuizRules, updateQuizRules, submitQuizRules } from "../validators/quizValidators.js";

const router = Router();

router.use(protect);

router.get("/", listQuizzes);
router.post("/", authorize("teacher"), createQuizRules, validate, createQuiz);

router.get("/:id", getQuiz);
router.put("/:id", authorize("teacher", "admin"), updateQuizRules, validate, updateQuiz);
router.delete("/:id", authorize("teacher", "admin"), deleteQuiz);

// Taking a quiz (students)
router.post("/:id/start", authorize("student"), startQuiz);
router.post("/:id/submit", authorize("student"), submitQuizRules, validate, submitQuiz);
router.get("/:id/my-result", authorize("student"), getMyResult);

// Results (the quiz's teacher, or an admin)
router.get("/:id/results", authorize("teacher", "admin"), getQuizResults);

export default router;