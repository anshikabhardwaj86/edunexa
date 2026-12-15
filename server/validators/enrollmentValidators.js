import { body } from "express-validator";

export const enrollRules = [body("courseId").isMongoId().withMessage("A valid course is required.")];

export const progressRules = [
  body("materialId").isMongoId().withMessage("A valid material is required."),
  body("completed").isBoolean().withMessage("completed must be true or false.").bail().toBoolean(),
];