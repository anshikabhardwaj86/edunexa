import { Router } from "express";
import { getAdminAnalytics } from "../controllers/analyticsController.js";
import { getPlatformAnalytics } from "../controllers/platformAnalyticsController.js";
import { getTeacherAnalytics } from "../controllers/teacherAnalyticsController.js";
import { getTeacherStudentPerformance } from "../controllers/teacherPerformanceController.js";
import { getStudentAnalytics } from "../controllers/studentAnalyticsController.js";
import { getPerformance } from "../controllers/insightsController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/admin", protect, authorize("admin"), getAdminAnalytics);
router.get("/admin/platform", protect, authorize("admin"), getPlatformAnalytics);

router.get("/teacher", protect, authorize("teacher"), getTeacherAnalytics);
router.get("/teacher/performance", protect, authorize("teacher"), getTeacherStudentPerformance);

router.get("/student", protect, authorize("student"), getStudentAnalytics);
router.get("/student/performance", protect, authorize("student"), getPerformance);

export default router;