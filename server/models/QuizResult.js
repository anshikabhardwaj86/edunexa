import mongoose from "mongoose";

const answerSchema = new mongoose.Schema(
  {
    questionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    selectedIndex: { type: Number, default: null }, // null = left unanswered
    correct: { type: Boolean, default: false },
    marksAwarded: { type: Number, default: 0 },
  },
  { _id: false }
);

const quizResultSchema = new mongoose.Schema(
  {
    quiz: { type: mongoose.Schema.Types.ObjectId, ref: "Quiz", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    score: { type: Number, default: 0 },
    totalMarks: { type: Number, default: 0 },
    answers: { type: [answerSchema], default: [] },
    status: { type: String, enum: ["in_progress", "completed", "expired"], default: "in_progress" },
    startedAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    attemptedAt: { type: Date, default: null }, // when the attempt was finished
  },
  { timestamps: true }
);

// One attempt per student per quiz
quizResultSchema.index({ quiz: 1, student: 1 }, { unique: true });

const QuizResult = mongoose.model("QuizResult", quizResultSchema);
export default QuizResult;