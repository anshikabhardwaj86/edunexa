import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const ROLES = ["admin", "teacher", "student"];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [60, "Name must be at most 60 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please provide a valid email address"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false, // never returned in queries unless asked for explicitly
    },
    role: {
      type: String,
      enum: { values: ROLES, message: "Role must be admin, teacher or student" },
      default: "student",
    },
    profileImage: { type: String, default: "" },
    bio: { type: String, trim: true, maxlength: [300, "Bio must be at most 300 characters"], default: "" },
        // Used by the course recommendation module
    interests: [{ type: mongoose.Schema.Types.ObjectId, ref: "Category" }],
    preferredLevel: { type: String, enum: ["", "beginner", "intermediate", "advanced"], default: "" },
    isActive: { type: Boolean, default: true }, // lets an admin deactivate an account
  },
  { timestamps: true } // adds createdAt and updatedAt
);

// Hash the password before saving, but only when it was set or changed.
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.matchPassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

const User = mongoose.model("User", userSchema);
export default User;