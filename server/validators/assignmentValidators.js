import { body } from "express-validator";

const title = (chain) =>
  chain
    .isString().withMessage("Title is required.").bail()
    .trim()
    .isLength({ min: 3, max: 120 }).withMessage("Title must be 3 to 120 characters.");

const description = (chain) =>
  chain
    .isString().withMessage("Description is required.").bail()
    .trim()
    .isLength({ min: 10, max: 3000 }).withMessage("Description must be 10 to 3000 characters.");

const deadline = (chain) =>
  chain.isISO8601().withMessage("Enter a valid deadline date and time.").bail().toDate();

const maxMarks = (chain) =>
  chain
    .isInt({ min: 1, max: 1000 }).withMessage("Maximum marks must be a whole number from 1 to 1000.").bail()
    .toInt();

export const createAssignmentRules = [
  body("course").isMongoId().withMessage("Choose a course."),
  title(body("title")),
  description(body("description")),
  deadline(body("deadline")),
  maxMarks(body("maxMarks").optional()),
];

export const updateAssignmentRules = [
  title(body("title").optional()),
  description(body("description").optional()),
  deadline(body("deadline").optional()),
  maxMarks(body("maxMarks").optional()),
  body("removeAttachment").optional().isIn(["true", "false"]).withMessage("Invalid value."),
];