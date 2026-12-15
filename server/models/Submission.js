import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    submittedFile: { type: String, default: "" }, // stored path, e.g. /uploads/submissions/xxxx.pdf
    submittedFileName: { type: String, default: "", maxlength: 100 }, // original name, for display
    submissionText: {
      type: String,
      trim: true,
      maxlength: [5000, "Your answer must be at most 5000 characters"],
      default: "",
    },
    marks: { type: Number, min: [0, "Marks cannot be negative"], default: null },
    feedback: { type: String, trim: true, maxlength: [1000, "Feedback must be at most 1000 characters"], default: "" },
    status: { type: String, enum: ["submitted", "late", "graded"], default: "submitted" },
    isLate: { type: Boolean, default: false },
    submittedAt: { type: Date, default: Date.now },
    gradedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// A student has at most one submission per assignment
submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

const Submission = mongoose.model("Submission", submissionSchema);
export default Submission;