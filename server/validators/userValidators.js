import { body } from "express-validator";

const nameRule = (chain) =>
  chain
    .isString().withMessage("Name must be text.").bail()
    .trim()
    .isLength({ min: 2, max: 60 }).withMessage("Name must be 2 to 60 characters.");

const emailRule = (chain) =>
  chain
    .isString().withMessage("Email must be text.").bail()
    .trim()
    .isEmail().withMessage("Enter a valid email address.").bail()
    .toLowerCase();

const passwordRule = (chain) =>
  chain
    .isString().withMessage("Password must be text.").bail()
    .isLength({ min: 8, max: 72 }).withMessage("Password must be 8 to 72 characters.").bail()
    .matches(/[A-Za-z]/).withMessage("Password must include at least one letter.").bail()
    .matches(/\d/).withMessage("Password must include at least one number.");

// Admin creates a student or teacher
export const createUserRules = [
  nameRule(body("name").exists().withMessage("Name is required.").bail()),
  emailRule(body("email").exists().withMessage("Email is required.").bail()),
  passwordRule(body("password").exists().withMessage("Password is required.").bail()),
  body("role").isIn(["student", "teacher"]).withMessage("Role must be student or teacher."),
];

// Admin edits a user. Every field is optional.
export const updateUserRules = [
  nameRule(body("name").optional()),
  emailRule(body("email").optional()),
  passwordRule(body("password").optional({ values: "falsy" })),
  body("role").optional().isIn(["student", "teacher"]).withMessage("Role must be student or teacher."),
  body("isActive").optional().isBoolean().withMessage("isActive must be true or false.").bail().toBoolean(),
];

// A user edits their own profile
export const updateProfileRules = [
  nameRule(body("name").optional()),
  body("bio")
    .optional()
    .isString().withMessage("Bio must be text.").bail()
    .trim()
    .isLength({ max: 300 }).withMessage("Bio must be at most 300 characters."),
];

export const changePasswordRules = [
  body("currentPassword").isString().withMessage("Current password is required.").bail().notEmpty().withMessage("Current password is required."),
  passwordRule(body("newPassword").exists().withMessage("New password is required.").bail()),
];