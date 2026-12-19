import { notifyCourseStudents } from "../services/notificationService.js";
import path from "path";
import Course from "../models/Course.js";
import ApiError from "../utils/ApiError.js";
import deleteUpload from "../utils/deleteUpload.js";
import { UPLOADS_DIR } from "../config/paths.js";
import { canAccessMaterials } from "../utils/materialAccess.js";

const MAX_MATERIALS = 50;

const formatMaterial = (m) => ({
  id: m._id,
  title: m.title,
  type: m.type,
  videoUrl: m.videoUrl,
  createdAt: m.createdAt,
});

// POST /api/courses/:id/materials  (a PDF upload or a video link)
export const addMaterial = async (req, res) => {
  const course = req.course; // set by loadManagedCourse
  const { title, type, videoUrl } = req.body;

  if (course.materials.length >= MAX_MATERIALS) {
    throw new ApiError(400, `A course can have at most ${MAX_MATERIALS} materials.`);
  }

  let material;
  if (type === "pdf") {
    if (!req.file) throw new ApiError(400, "Choose a PDF file to upload.");
    material = { title, type, fileUrl: `/uploads/materials/${req.file.filename}` };
  } else {
    if (req.file) throw new ApiError(400, "A video link cannot include a file.");
    material = { title, type, videoUrl };
  }

  course.materials.push(material);
  await course.save();

  const added = course.materials[course.materials.length - 1];
    await notifyCourseStudents(course._id, {
    type: "material",
    title: `New material in ${course.title}`,
    message: added.title,
    link: `/student/courses/${course._id}`,
  });

  res.status(201).json({ success: true, material: formatMaterial(added) });
};

// DELETE /api/courses/:id/materials/:materialId
export const deleteMaterial = async (req, res) => {
  const course = req.course;

  const material = course.materials.id(req.params.materialId);
  if (!material) throw new ApiError(404, "Material not found.");

  const fileUrl = material.fileUrl;
  course.materials.pull(material._id);
  await course.save();
  await deleteUpload(fileUrl);

  res.json({ success: true, message: "Material deleted." });
};

// GET /api/courses/:id/materials/:materialId/file  (protected PDF download)
export const getMaterialFile = async (req, res, next) => {
  const course = await Course.findById(req.params.id);
  if (!course) throw new ApiError(404, "Course not found.");

  // Today: the course's teacher and admins. Phase 9 adds enrolled students.
   // The course's teacher, admins, and students enrolled in the course
  if (!(await canAccessMaterials(course, req.user))) {
    throw new ApiError(403, "You do not have access to this file.");
  }
  const material = course.materials.id(req.params.materialId);
  if (!material || material.type !== "pdf" || !material.fileUrl) {
    throw new ApiError(404, "File not found.");
  }

  const fullPath = path.join(UPLOADS_DIR, material.fileUrl.replace("/uploads/", ""));
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) throw new ApiError(404, "File not found.");

  const safeName = material.title.replace(/[^\w\- ]+/g, "").trim().slice(0, 60) || "material";
  res.setHeader("Content-Disposition", `inline; filename="${safeName}.pdf"`);
  res.sendFile(fullPath, (err) => {
    if (err && !res.headersSent) next(new ApiError(404, "File not found."));
  });
};