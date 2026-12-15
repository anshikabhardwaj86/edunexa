import User from "../models/User.js";
import Course from "../models/Course.js";
import Enrollment from "../models/Enrollment.js";
import formatUser from "../utils/formatUser.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const PEOPLE = ["student", "teacher"];

// GET /api/analytics/admin
export const getAdminAnalytics = async (req, res) => {
  const now = new Date();
  const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const chartStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

  const [roleCounts, activeUsers, newThisMonth, monthly, recentUsers, courseCount, enrollmentCount] =
    await Promise.all([
      User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
      User.countDocuments({ isActive: true }),
      User.countDocuments({ createdAt: { $gte: monthStart }, role: { $in: PEOPLE } }),
      User.aggregate([
        { $match: { createdAt: { $gte: chartStart }, role: { $in: PEOPLE } } },
        {
          $group: {
            _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" }, role: "$role" },
            count: { $sum: 1 },
          },
        },
      ]),
      User.find().sort({ createdAt: -1 }).limit(5),
      Course.countDocuments(),
      Enrollment.countDocuments(),
    ]);

  const byRole = Object.fromEntries(roleCounts.map((r) => [r._id, r.count]));
  const totalUsers = roleCounts.reduce((sum, r) => sum + r.count, 0);

  // Last 6 months, with zeros where nobody registered
  const registrationsByMonth = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const countFor = (role) =>
      monthly.find((x) => x._id.y === y && x._id.m === m && x._id.role === role)?.count || 0;

    registrationsByMonth.push({
      label: MONTHS[m - 1],
      students: countFor("student"),
      teachers: countFor("teacher"),
    });
  }

  res.json({
    success: true,
    totals: {
      students: byRole.student || 0,
      teachers: byRole.teacher || 0,
      admins: byRole.admin || 0,
      activeUsers,
      inactiveUsers: totalUsers - activeUsers,
      newThisMonth,
      courses: courseCount,
      enrollments: enrollmentCount,
    },
    registrationsByMonth,
    recentUsers: recentUsers.map(formatUser),
  });
};