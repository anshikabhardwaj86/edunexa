import fs from "fs";

// Runs when no route matches the request.
export const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
};

// Central error handler: every error ends up here and is returned as JSON.
export const errorHandler = (err, req, res, next) => {
  // If a file was uploaded during a request that failed, remove it
  if (req.file?.path) fs.unlink(req.file.path, () => {});

  let status = err.statusCode || (res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || "Server error";

  // Mongoose validation error (e.g. a required field is missing)
  if (err.name === "ValidationError" && err.errors) {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(", ");
  }

  // Invalid MongoDB ObjectId (e.g. /api/courses/abc)
  if (err.name === "CastError") {
    status = 400;
    message = `Invalid ${err.path}`;
  }

  // Duplicate unique value (e.g. an email already registered)
  if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {})[0] || "value";
    message = `${field} already exists`;
  }

  // Upload problems (file too large, wrong field name)
  if (err.name === "MulterError") {
    status = 400;
    message =
      err.code === "LIMIT_FILE_SIZE"
        ? "The file is too large."
        : err.code === "LIMIT_UNEXPECTED_FILE"
          ? "Unexpected file field."
          : err.message;
  }

  res.status(status).json({
    success: false,
    message,
    ...(process.env.NODE_ENV !== "production" && { stack: err.stack }),
  });
};