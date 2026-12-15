import Category from "../models/Category.js";
import ApiError from "../utils/ApiError.js";
import { buildStudentPerformance, THRESHOLDS } from "../services/performanceService.js";
import { getRecommendations, POINTS } from "../services/recommendationService.js";

// GET /api/analytics/student/performance  (student)
export const getPerformance = async (req, res) => {
  const { report } = await buildStudentPerformance(req.user._id);
  res.json({ success: true, ...report, thresholds: THRESHOLDS });
};

// GET /api/recommendations  (student)
export const getRecommendationList = async (req, res) => {
  const { targetLevel, recommendations } = await getRecommendations(req.user);

  res.json({
    success: true,
    method: "rule-based", // no machine learning is used
    rules: POINTS,
    thresholds: THRESHOLDS,
    targetLevel,
    recommendations,
    preferences: {
      interests: (req.user.interests || []).map(String),
      preferredLevel: req.user.preferredLevel || "",
    },
  });
};

// PUT /api/recommendations/preferences  (student)
export const updatePreferences = async (req, res) => {
  const interests = [...new Set(req.body.interests)];

  if (interests.length > 0) {
    const found = await Category.countDocuments({ _id: { $in: interests } });
    if (found !== interests.length) throw new ApiError(400, "One or more selected interests do not exist.");
  }

  req.user.interests = interests;
  req.user.preferredLevel = req.body.preferredLevel;
  await req.user.save();

  res.json({ success: true, message: "Preferences saved." });
};