import fs from "fs";
import { validationResult } from "express-validator";

// Runs after the validation rules. Stops the request if any rule failed.
export const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  // Remove the uploaded file, since the request is being rejected
  if (req.file?.path) fs.unlink(req.file.path, () => {});

  const errors = result.array().map((e) => ({ field: e.path, message: e.msg }));
  res.status(400).json({ success: false, message: errors[0].message, errors });
};