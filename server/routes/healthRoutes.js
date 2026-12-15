import { Router } from "express";
import mongoose from "mongoose";

const router = Router();

const dbStates = ["disconnected", "connected", "connecting", "disconnecting"];

// GET /api/health: tells you if the server and database are working
router.get("/", (req, res) => {
  res.json({
    success: true,
    message: "EduNexa API is running",
    database: dbStates[mongoose.connection.readyState] || "unknown",
    time: new Date().toISOString(),
  });
});

export default router;