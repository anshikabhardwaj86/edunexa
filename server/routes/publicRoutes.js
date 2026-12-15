import { Router } from "express";
import rateLimit from "express-rate-limit";
import { getPublicStats, listPublicCourses } from "../controllers/publicController.js";

const router = Router();

// These routes need no login, so limit how often one visitor can call them
router.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests. Please slow down." },
  })
);

router.get("/stats", getPublicStats);
router.get("/courses", listPublicCourses);

export default router;