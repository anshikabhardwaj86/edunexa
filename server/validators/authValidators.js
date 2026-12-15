import { body } from "express-validator";

export const registerRules = [
  body("name")
    .isString().withMessage("Name is required.").bail()
    .trim()
    .isLength({ min: 2, max: 60 }).withMessage("Name must be 2 to 60 characters."),
  body("email")
    .isString().withMessage("Email is required.").bail()
    .trim()
    .isEmail().withMessage("Enter a valid email address.").bail()
    .toLowerCase(),
  body("password")
    .isString().withMessage("Password is required.").bail()
    .isLength({ min: 8, max: 72 }).withMessage("Password must be 8 to 72 characters.").bail()
    .matches(/[A-Za-z]/).withMessage("Password must include at least one letter.").bail()
    .matches(/\d/).withMessage("Password must include at least one number."),
];

export const loginRules = [
  body("email")
    .isString().withMessage("Email is required.").bail()
    .trim()
    .isEmail().withMessage("Enter a valid email address.").bail()
    .toLowerCase(),
  body("password").isString().withMessage("Password is required.").bail().notEmpty().withMessage("Password is required."),
];