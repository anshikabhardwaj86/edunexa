import Category from "../models/Category.js";
import Course from "../models/Course.js";
import ApiError from "../utils/ApiError.js";
import escapeRegex from "../utils/escapeRegex.js";

const formatCategory = (c, courseCount = 0) => ({
  id: c._id,
  name: c.name,
  description: c.description,
  courseCount,
});

// Case-insensitive duplicate check ("web development" = "Web Development")
const findByName = (name, excludeId) =>
  Category.findOne({
    name: new RegExp(`^${escapeRegex(name)}$`, "i"),
    ...(excludeId && { _id: { $ne: excludeId } }),
  });

// GET /api/categories  (public)
export const listCategories = async (req, res) => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }),
    Course.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
  ]);

  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  res.json({
    success: true,
    categories: categories.map((c) => formatCategory(c, countMap.get(String(c._id)) || 0)),
  });
};

// POST /api/categories  (admin)
export const createCategory = async (req, res) => {
  const { name, description } = req.body;

  if (await findByName(name)) throw new ApiError(409, "A category with this name already exists.");

  const category = await Category.create({ name, description });
  res.status(201).json({ success: true, category: formatCategory(category) });
};

// PUT /api/categories/:id  (admin)
export const updateCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, "Category not found.");

  const { name, description } = req.body;

  if (name !== undefined && name !== category.name) {
    if (await findByName(name, category._id)) {
      throw new ApiError(409, "A category with this name already exists.");
    }
    category.name = name;
  }
  if (description !== undefined) category.description = description;

  await category.save();
  const courseCount = await Course.countDocuments({ category: category._id });
  res.json({ success: true, category: formatCategory(category, courseCount) });
};

// DELETE /api/categories/:id  (admin)
export const deleteCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, "Category not found.");

  const inUse = await Course.countDocuments({ category: category._id });
  if (inUse > 0) {
    throw new ApiError(409, `This category has ${inUse} course(s). Move or delete them first.`);
  }

  await category.deleteOne();
  res.json({ success: true, message: "Category deleted." });
};