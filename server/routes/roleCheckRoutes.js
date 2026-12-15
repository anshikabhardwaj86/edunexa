import { Router } from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/admin", protect, authorize("admin"), (req, res) => {
  res.json({ success: true, message: "Admin endpoint: access granted." });
});
router.get("/teacher", protect, authorize("teacher"), (req, res) => {
  res.json({ success: true, message: "Teacher endpoint: access granted." });
});
router.get("/student", protect, authorize("student"), (req, res) => {
  res.json({ success: true, message: "Student endpoint: access granted." });
});

export default router;