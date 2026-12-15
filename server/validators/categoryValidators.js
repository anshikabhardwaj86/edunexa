import { body } from "express-validator";

export const createCategoryRules = [
  body("name")
    .isString().withMessage("Category name is required.").bail()
    .trim()
    .isLength({ min: 2, max: 40 }).withMessage("Category name must be 2 to 40 characters."),
  body("description")
    .optional()
    .isString().withMessage("Description must be text.").bail()
    .trim()
    .isLength({ max: 200 }).withMessage("Description must be at most 200 characters."),
];

export const updateCategoryRules = [
  body("name")
    .optional()
    .isString().withMessage("Category name must be text.").bail()
    .trim()
    .isLength({ min: 2, max: 40 }).withMessage("Category name must be 2 to 40 characters."),
  body("description")
    .optional()
    .isString().withMessage("Description must be text.").bail()
    .trim()
    .isLength({ max: 200 }).withMessage("Description must be at most 200 characters."),
];