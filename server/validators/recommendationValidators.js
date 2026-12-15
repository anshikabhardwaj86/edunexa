import { body } from "express-validator";

export const preferenceRules = [
  body("interests").isArray({ max: 10 }).withMessage("Choose up to 10 interests."),
  body("interests.*").isMongoId().withMessage("Invalid interest."),
  body("preferredLevel")
    .isIn(["", "beginner", "intermediate", "advanced"])
    .withMessage("Choose a valid level."),
];