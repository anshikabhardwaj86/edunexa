import Assignment from "../models/Assignment.js";
import Submission from "../models/Submission.js";
import Quiz from "../models/Quiz.js";
import QuizResult from "../models/QuizResult.js";
import deleteUpload from "./deleteUpload.js";

// Deletes the submissions matching a filter, and their uploaded files.
export const removeSubmissions = async (filter) => {
  const submissions = await Submission.find(filter).select("submittedFile");
  if (submissions.length === 0) return;

  await Submission.deleteMany({ _id: { $in: submissions.map((s) => s._id) } });
  await Promise.all(submissions.map((s) => deleteUpload(s.submittedFile)));
};

// Deletes the assignments matching a filter, with their attachments and all their submissions.
export const removeAssignments = async (filter) => {
  const assignments = await Assignment.find(filter).select("attachment");
  if (assignments.length === 0) return;

  const ids = assignments.map((a) => a._id);
  await removeSubmissions({ assignment: { $in: ids } });
  await Assignment.deleteMany({ _id: { $in: ids } });
  await Promise.all(assignments.map((a) => deleteUpload(a.attachment)));
};

// Deletes quiz results matching a filter.
export const removeQuizResults = (filter) => QuizResult.deleteMany(filter);

// Deletes the quizzes matching a filter, together with all their results.
export const removeQuizzes = async (filter) => {
  const ids = await Quiz.distinct("_id", filter);
  if (ids.length === 0) return;

  await QuizResult.deleteMany({ quiz: { $in: ids } });
  await Quiz.deleteMany({ _id: { $in: ids } });
};