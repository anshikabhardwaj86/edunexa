// completedLessons: ids the student marked complete (may include materials a teacher later deleted)
// materials: the course's current materials
export const calculateProgress = (completedLessons, materials) => {
  const currentIds = new Set(materials.map((m) => String(m._id)));
  const completed = completedLessons.filter((id) => currentIds.has(String(id))).length;
  const total = currentIds.size;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return { completed, total, percentage };
};