import { notifyUsers } from "../services/notificationService.js";
import deleteUpload from "../utils/deleteUpload.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import generateToken from "../utils/generateToken.js";
import formatUser from "../utils/formatUser.js";

// POST /api/auth/register  (public: always creates a student)
export const register = async (req, res) => {
  const { name, email, password } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw new ApiError(409, "An account with this email already exists.");

  const user = await User.create({ name, email, password, role: "student" });

    await notifyUsers([user._id], {
    type: "welcome",
    title: "Welcome to EduNexa!",
    message: "Browse the courses and enroll in one to start learning.",
    link: "/student/explore",
  });

  res.status(201).json({ success: true, token: generateToken(user._id), user: formatUser(user) });
};

// POST /api/auth/login
export const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  // Same message for "no such email" and "wrong password"
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, "Invalid email or password.");
  }
  if (!user.isActive) {
    throw new ApiError(403, "Your account has been deactivated. Contact an administrator.");
  }

  res.json({ success: true, token: generateToken(user._id), user: formatUser(user) });
};

// GET /api/auth/me
export const getMe = async (req, res) => {
  res.json({ success: true, user: formatUser(req.user) });
};

// PUT /api/auth/profile  (any logged-in user edits their own name and bio)
export const updateProfile = async (req, res) => {
  const { name, bio } = req.body;
  if (name !== undefined) req.user.name = name;
  if (bio !== undefined) req.user.bio = bio;
  await req.user.save();
  res.json({ success: true, user: formatUser(req.user) });
};

// PUT /api/auth/password  (any logged-in user changes their own password)
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+password");

  // Status 400 (not 401): a 401 would make the app log the user out.
  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(400, "Current password is incorrect.");
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, "New password must be different from the current one.");
  }

  user.password = newPassword; // hashed automatically on save
  await user.save();

  res.json({ success: true, message: "Password updated successfully." });
};
// PUT /api/auth/avatar  (any logged-in user uploads a profile photo)
export const updateAvatar = async (req, res) => {
  if (!req.file) throw new ApiError(400, "Choose an image to upload.");

  const oldPhoto = req.user.profileImage;
  req.user.profileImage = `/uploads/avatars/${req.file.filename}`;
  await req.user.save();

  // Remove the replaced photo only after the new one is saved
  await deleteUpload(oldPhoto);

  res.json({ success: true, user: formatUser(req.user) });
};

// DELETE /api/auth/avatar  (remove the profile photo)
export const removeAvatar = async (req, res) => {
  const oldPhoto = req.user.profileImage;
  req.user.profileImage = "";
  await req.user.save();
  await deleteUpload(oldPhoto);

  res.json({ success: true, user: formatUser(req.user) });
};