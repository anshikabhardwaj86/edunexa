import mongoose from "mongoose";

export const DIFFICULTIES = ["beginner", "intermediate", "advanced"];

// Study materials live inside the course (used in Part 2)
const materialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Material title is required"],
      trim: true,
      maxlength: [100, "Material title must be at most 100 characters"],
    },
    type: { type: String, enum: ["pdf", "video"], required: true },
    fileUrl: { type: String, default: "" }, // for PDFs
    videoUrl: { type: String, default: "" }, // for video links
  },
  { timestamps: true }
);

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [100, "Title must be at most 100 characters"],
    },
    description: {
      type: String,
      required: [true, "Course description is required"],
      trim: true,
      minlength: [20, "Description must be at least 20 characters"],
      maxlength: [2000, "Description must be at most 2000 characters"],
    },
    thumbnail: { type: String, default: "" },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: [true, "Category is required"] },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    difficulty: {
      type: String,
      enum: { values: DIFFICULTIES, message: "Difficulty must be beginner, intermediate or advanced" },
      default: "beginner",
    },
    duration: { type: String, trim: true, maxlength: [40, "Duration must be at most 40 characters"], default: "" },
    learningObjectives: { type: [String], default: [] },
    materials: { type: [materialSchema], default: [] },
  },
  { timestamps: true }
);

const Course = mongoose.model("Course", courseSchema);
export default Course;