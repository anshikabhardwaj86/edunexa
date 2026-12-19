import { Router } from "express";
import {
  register,
  login,
  getMe,
  updateProfile,
  changePassword,
  updateAvatar,
  removeAvatar,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { avatarUpload, verifyUpload } from "../middleware/upload.js";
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

// Profile photo
router.put("/avatar", protect, avatarUpload, verifyUpload, updateAvatar);
router.delete("/avatar", protect, removeAvatar);

export default router;