import Assignment from "../models/Assignment.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import Submission from "../models/Submission.js";

// GET /api/analytics/teacher
export const getTeacherAnalytics = async (req, res) => {
  const courses = await Course.find({ teacher: req.user._id })
    .select("title difficulty thumbnail materials.type createdAt category")
    .populate("category", "name")
    .sort({ createdAt: -1 });

  const courseIds = courses.map((c) => c._id);

  const [perCourseCounts, uniqueStudents, assignmentIds] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
    Enrollment.distinct("student", { course: { $in: courseIds } }),
    Assignment.distinct("_id", { teacher: req.user._id }),
  ]);

  // Submissions waiting to be graded
  const toGrade = await Submission.countDocuments({
    assignment: { $in: assignmentIds },
    status: { $ne: "graded" },
  });

  const countMap = new Map(perCourseCounts.map((r) => [String(r._id), r.count]));
  const enrollments = perCourseCounts.reduce((sum, r) => sum + r.count, 0);

  let pdfs = 0;
  let videos = 0;
  let withoutMaterials = 0;

  const perCourse = courses.map((c) => {
    const p = c.materials.filter((m) => m.type === "pdf").length;
    const v = c.materials.filter((m) => m.type === "video").length;
    pdfs += p;
    videos += v;
    if (p + v === 0) withoutMaterials += 1;

    return {
      id: c._id,
      title: c.title,
      category: c.category?.name || "",
      difficulty: c.difficulty,
      thumbnail: c.thumbnail,
      pdfs: p,
      videos: v,
      students: countMap.get(String(c._id)) || 0,
      createdAt: c.createdAt,
    };
  });

  res.json({
    success: true,
    totals: {
      courses: courses.length,
      students: uniqueStudents.length,
      enrollments,
      pdfs,
      videos,
      withoutMaterials,
      assignments: assignmentIds.length,
      toGrade,
    },
    materialsPerCourse: perCourse.slice(0, 6).map((c) => ({
      label: c.title.length > 18 ? `${c.title.slice(0, 17)}…` : c.title,
      fullTitle: c.title,
      pdfs: c.pdfs,
      videos: c.videos,
    })),
    recentCourses: perCourse.slice(0, 5),
  });
};