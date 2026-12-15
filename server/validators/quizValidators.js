import { body } from "express-validator";

const title = (chain) =>
  chain
    .isString().withMessage("Title is required.").bail()
    .trim()
    .isLength({ min: 3, max: 120 }).withMessage("Title must be 3 to 120 characters.");

const description = (chain) =>
  chain
    .optional()
    .isString().withMessage("Description must be text.").bail()
    .trim()
    .isLength({ max: 500 }).withMessage("Description must be at most 500 characters.");

const duration = (chain) =>
  chain
    .isInt({ min: 1, max: 180 }).withMessage("Duration must be a whole number of minutes from 1 to 180.").bail()
    .toInt();

// Rules for every question inside the "questions" list
const questionRules = [
  body("questions.*.text")
    .isString().withMessage("Every question needs text.").bail()
    .trim()
    .isLength({ min: 3, max: 500 }).withMessage("Each question must be 3 to 500 characters."),
  body("questions.*.options").isArray({ min: 2, max: 6 }).withMessage("Each question needs 2 to 6 options."),
  body("questions.*.options.*")
    .isString().withMessage("Options must be text.").bail()
    .trim()
    .isLength({ min: 1, max: 200 }).withMessage("Each option must be 1 to 200 characters."),
  body("questions.*.correctIndex")
    .isInt({ min: 0, max: 5 }).withMessage("Choose the correct option for every question.").bail()
    .toInt()
    .custom((value, { req, path }) => {
      const index = Number(path.match(/questions\[(\d+)\]/)?.[1]);
      const options = req.body.questions?.[index]?.options;
      if (!Array.isArray(options) || value >= options.length) {
        throw new Error("The correct option must be one of the options.");
      }
      return true;
    }),
  body("questions.*.marks")
    .optional()
    .isInt({ min: 1, max: 10 }).withMessage("Marks per question must be 1 to 10.").bail()
    .toInt(),
  body("questions.*.explanation")
    .optional()
    .isString().withMessage("Explanation must be text.").bail()
    .trim()
    .isLength({ max: 300 }).withMessage("Explanation must be at most 300 characters."),
];

export const createQuizRules = [
  body("course").isMongoId().withMessage("Choose a course."),
  title(body("title")),
  description(body("description")),
  duration(body("duration")),
  body("questions").isArray({ min: 1, max: 50 }).withMessage("Add between 1 and 50 questions."),
  ...questionRules,
];

export const updateQuizRules = [
  title(body("title").optional()),
  description(body("description")),
  duration(body("duration").optional()),
  body("questions").optional().isArray({ min: 1, max: 50 }).withMessage("Add between 1 and 50 questions."),
  ...questionRules,
];

export const submitQuizRules = [
  body("answers").isArray({ max: 100 }).withMessage("Answers must be a list."),
  body("answers.*.questionId").isMongoId().withMessage("Invalid question."),
  body("answers.*.selectedIndex")
    .optional({ values: "null" })
    .isInt({ min: 0, max: 5 }).withMessage("Invalid answer.").bail()
    .toInt(),
];