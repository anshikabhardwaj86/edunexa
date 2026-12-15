import { body } from "express-validator";

export const submitRules = [
  body("assignmentId").isMongoId().withMessage("A valid assignment is required."),
  body("submissionText")
    .optional()
    .isString().withMessage("Your answer must be text.").bail()
    .isLength({ max: 5000 }).withMessage("Your answer must be at most 5000 characters."),
  body("removeFile").optional().isIn(["true", "false"]).withMessage("Invalid value."),
];

export const gradeRules = [
  body("marks")
    .isFloat({ min: 0 }).withMessage("Enter the marks as a number, 0 or more.").bail()
    .toFloat(),
  body("feedback")
    .optional()
    .isString().withMessage("Feedback must be text.").bail()
    .trim()
    .isLength({ max: 1000 }).withMessage("Feedback must be at most 1000 characters."),
];