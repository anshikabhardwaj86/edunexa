import mongoose from "mongoose";

const questionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, "Question text is required"],
    trim: true,
    minlength: [3, "A question must be at least 3 characters"],
    maxlength: [500, "A question must be at most 500 characters"],
  },
  options: {
    type: [String],
    validate: [(v) => v.length >= 2 && v.length <= 6, "Each question needs 2 to 6 options"],
  },
  correctIndex: { type: Number, required: [true, "Choose the correct option"], min: 0 },
  marks: { type: Number, default: 1, min: 1, max: 10 },
  explanation: { type: String, trim: true, maxlength: [300, "Explanation must be at most 300 characters"], default: "" },
});

// The correct option must be one of the options
questionSchema.path("correctIndex").validate(function (value) {
  return Array.isArray(this.options) && value < this.options.length;
}, "The correct option must be one of the options");

const quizSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Quiz title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [120, "Title must be at most 120 characters"],
    },
    description: { type: String, trim: true, maxlength: [500, "Description must be at most 500 characters"], default: "" },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Course", required: true, index: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    questions: { type: [questionSchema], default: [] },
    totalMarks: { type: Number, default: 0 },
    duration: {
      type: Number, // minutes
      required: [true, "Duration is required"],
      min: [1, "Duration must be at least 1 minute"],
      max: [180, "Duration must be at most 180 minutes"],
    },
  },
  { timestamps: true }
);

// Total marks are always calculated from the questions, never trusted from the client
quizSchema.pre("validate", function () {
  this.totalMarks = this.questions.reduce((sum, q) => sum + (q.marks || 1), 0);
});

const Quiz = mongoose.model("Quiz", quizSchema);
export default Quiz;