import Notification from "../models/Notification.js";
import deleteUpload from "../utils/deleteUpload.js";
import { removeSubmissions, removeQuizResults } from "../utils/cascade.js";
import Enrollment from "../models/Enrollment.js";
import Course from "../models/Course.js";
import User, { ROLES } from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import formatUser from "../utils/formatUser.js";

// Stops search text from being treated as a regex pattern
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/users?role=student&search=ann&page=1&limit=10
export const listUsers = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

  const filter = {};
  if (typeof req.query.role === "string" && ROLES.includes(req.query.role)) {
    filter.role = req.query.role;
  }
  if (typeof req.query.search === "string" && req.query.search.trim()) {
    const pattern = new RegExp(escapeRegex(req.query.search.trim()), "i");
    filter.$or = [{ name: pattern }, { email: pattern }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    users: users.map(formatUser),
    total,
    page,
    pages: Math.max(Math.ceil(total / limit), 1),
  });
};

// GET /api/users/:id
export const getUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found.");
  res.json({ success: true, user: formatUser(user) });
};

// POST /api/users  (admin creates a student or teacher)
export const createUser = async (req, res) => {
  const { name, email, password, role } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, "An account with this email already exists.");

  const user = await User.create({ name, email, password, role });
  res.status(201).json({ success: true, user: formatUser(user) });
};

// PUT /api/users/:id
export const updateUser = async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found.");
  if (user.role === "admin") {
    throw new ApiError(403, "Admin accounts cannot be modified here.");
  }

  // Only these fields can be changed (nothing else from the request is used)
  const { name, email, password, role, isActive } = req.body;

  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;
  if (password) user.password = password; // hashed automatically on save

  if (email !== undefined && email !== user.email) {
    const taken = await User.findOne({ email, _id: { $ne: user._id } });
    if (taken) throw new ApiError(409, "An account with this email already exists.");
    user.email = email;
  }

  await user.save();
  res.json({ success: true, user: formatUser(user) });
};

// DELETE /api/users/:id
export const deleteUser = async (req, res) => {
  if (req.params.id === String(req.user._id)) {
    throw new ApiError(400, "You cannot delete your own account.");
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found.");
  if (user.role === "admin") {
    throw new ApiError(403, "Admin accounts cannot be deleted here.");
  }
    if (user.role === "teacher") {
    const courseCount = await Course.countDocuments({ teacher: user._id });
    if (courseCount > 0) {
      throw new ApiError(
        409,
        `This teacher owns ${courseCount} course(s). Delete their courses first, or deactivate the account instead.`
      );
    }
  }

    await user.deleteOne();
  await Enrollment.deleteMany({ student: user._id }); // remove their enrollments too
  await removeSubmissions({ student: user._id }); // and their submissions
  await removeQuizResults({ student: user._id }); // and their quiz results
  await deleteUpload(user.profileImage); // and their profile photo
  await Notification.deleteMany({ user: user._id }); // and their notifications
  res.json({ success: true, message: "User deleted." });
};