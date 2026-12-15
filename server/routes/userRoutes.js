import { Router } from "express";
import { listUsers, getUser, createUser, updateUser, deleteUser } from "../controllers/userController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validate.js";
import { createUserRules, updateUserRules } from "../validators/userValidators.js";

const router = Router();

// Every route here is for admins only
router.use(protect, authorize("admin"));

router.get("/", listUsers);
router.post("/", createUserRules, validate, createUser);
router.get("/:id", getUser);
router.put("/:id", updateUserRules, validate, updateUser);
router.delete("/:id", deleteUser);

export default router;