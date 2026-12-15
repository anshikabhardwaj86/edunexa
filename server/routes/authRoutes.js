import { Router } from "express";
import { register, login, getMe, updateProfile, changePassword } from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { authLimiter } from "../middleware/rateLimiters.js";
import { registerRules, loginRules } from "../validators/authValidators.js";
import { updateProfileRules, changePasswordRules } from "../validators/userValidators.js";

const router = Router();

router.post("/register", authLimiter, registerRules, validate, register);
router.post("/login", authLimiter, loginRules, validate, login);
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfileRules, validate, updateProfile);
router.put("/password", protect, changePasswordRules, validate, changePassword);

export default router;