import { body } from "express-validator";
import { DIFFICULTIES } from "../models/Course.js";

const title = (chain) =>
  chain
    .isString().withMessage("Title is required.").bail()
    .trim()
    .isLength({ min: 3, max: 100 }).withMessage("Title must be 3 to 100 characters.");

const description = (chain) =>
  chain
    .isString().withMessage("Description is required.").bail()
    .trim()
    .isLength({ min: 20, max: 2000 }).withMessage("Description must be 20 to 2000 characters.");

const category = (chain) => chain.isMongoId().withMessage("Choose a category.");

const difficulty = (chain) =>
  chain.isIn(DIFFICULTIES).withMessage("Difficulty must be beginner, intermediate or advanced.");

const extras = [
  body("duration")
    .optional()
    .isString().withMessage("Duration must be text.").bail()
    .trim()
    .isLength({ max: 40 }).withMessage("Duration must be at most 40 characters."),
  body("learningObjectives")
    .optional()
    .isString().withMessage("Learning objectives must be text.").bail()
    .isLength({ max: 1500 }).withMessage("Learning objectives are too long."),
];

export const createCourseRules = [
  title(body("title")),
  description(body("description")),
  category(body("category")),
  difficulty(body("difficulty")),
  ...extras,
];

export const updateCourseRules = [
  title(body("title").optional()),
  description(body("description").optional()),
  category(body("category").optional()),
  difficulty(body("difficulty").optional()),
  ...extras,
  body("removeThumbnail").optional().isIn(["true", "false"]).withMessage("Invalid value."),
];