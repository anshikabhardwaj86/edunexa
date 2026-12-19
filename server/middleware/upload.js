import fs from "fs";
import path from "path";
import crypto from "crypto";
import multer from "multer";
import { UPLOADS_DIR } from "../config/paths.js";
import { hasValidSignature } from "../utils/fileSignature.js";
import ApiError from "../utils/ApiError.js";

const IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp" };
const PDF_TYPES = { "application/pdf": ".pdf" };
const DOC_TYPES = {
  "application/pdf": ".pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
};

const makeUploader = ({ folder, allowed, maxSize, label, field }) => {
  const dir = path.join(UPLOADS_DIR, folder);
  fs.mkdirSync(dir, { recursive: true });

  return multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => cb(null, dir),
      // Random name + extension from the checked type. The original name is never used.
      filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${allowed[file.mimetype]}`),
    }),
    limits: { fileSize: maxSize, files: 1 },
    fileFilter: (req, file, cb) => {
      if (allowed[file.mimetype]) cb(null, true);
      else cb(new ApiError(400, `Invalid file type. Allowed: ${label}.`));
    },
  }).single(field);
};

const TEN_MB = 10 * 1024 * 1024;

// Course thumbnail: JPG, PNG or WEBP, up to 2 MB
export const thumbnailUpload = makeUploader({
  folder: "thumbnails",
  allowed: IMAGE_TYPES,
  maxSize: 2 * 1024 * 1024,
  label: "JPG, PNG or WEBP",
  field: "thumbnail",
});
// Profile picture: JPG, PNG or WEBP, up to 2 MB
export const avatarUpload = makeUploader({
  folder: "avatars",
  allowed: IMAGE_TYPES,
  maxSize: 2 * 1024 * 1024,
  label: "JPG, PNG or WEBP",
  field: "avatar",
});
// Study material: PDF, up to 10 MB
export const materialUpload = makeUploader({
  folder: "materials",
  allowed: PDF_TYPES,
  maxSize: TEN_MB,
  label: "PDF",
  field: "file",
});

// Assignment attachment from the teacher: PDF or DOCX, up to 10 MB
export const assignmentUpload = makeUploader({
  folder: "assignments",
  allowed: DOC_TYPES,
  maxSize: TEN_MB,
  label: "PDF or DOCX",
  field: "attachment",
});

// Student submission file: PDF or DOCX, up to 10 MB (used in Part 2)
export const submissionUpload = makeUploader({
  folder: "submissions",
  allowed: DOC_TYPES,
  maxSize: TEN_MB,
  label: "PDF or DOCX",
  field: "file",
});

// Runs after the upload: confirms the file's real contents match its type.
export const verifyUpload = async (req, res, next) => {
  if (req.file && !(await hasValidSignature(req.file))) {
    throw new ApiError(400, "The file contents do not match its type. Upload a genuine file.");
  }
  next();
};