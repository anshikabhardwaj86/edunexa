import { body } from "express-validator";

export const addMaterialRules = [
  body("title")
    .isString().withMessage("Title is required.").bail()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage("Title must be 2 to 100 characters."),
  body("type").isIn(["pdf", "video"]).withMessage("Type must be pdf or video."),
  // Only checked for video links. Only http/https is allowed (blocks javascript: links).
  body("videoUrl")
    .if(body("type").equals("video"))
    .isString().withMessage("Video link is required.").bail()
    .trim()
    .isURL({ protocols: ["http", "https"], require_protocol: true })
    .withMessage("Enter a valid link starting with http:// or https://").bail()
    .isLength({ max: 500 }).withMessage("The link is too long."),
];