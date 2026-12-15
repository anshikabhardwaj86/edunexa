import mongoose from "mongoose";

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Assignment title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [120, "Title must be at most 120 characters"],
    },
    description: {
      type: String,
      required: [true, "Assignment description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [3000, "Description must be at most 3000 characters"],
    },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    deadline: { type: Date, required: [true, "Deadline is required"] },
    maxMarks: {
      type: Number,
      min: [1, "Maximum marks must be at least 1"],
      max: [1000, "Maximum marks must be at most 1000"],
      default: 100,
    },
    attachment: { type: String, default: "" }, // stored path, e.g. /uploads/assignments/xxxx.pdf
    attachmentName: { type: String, default: "", maxlength: 100 }, // original file name, for display
  },
  { timestamps: true }
);

const Assignment = mongoose.model("Assignment", assignmentSchema);
export default Assignment;