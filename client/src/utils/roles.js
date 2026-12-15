// Where each role lands after login
export const dashboardPath = (role) =>
  ({ admin: "/admin", teacher: "/teacher", student: "/student" }[role] || "/");