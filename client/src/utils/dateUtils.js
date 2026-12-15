export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "-";

// "Due in 3 days" or "Overdue by 2 h"
export function dueLabel(deadline) {
  const diff = new Date(deadline) - new Date();
  const minutes = Math.max(Math.round(Math.abs(diff) / 60000), 1);

  let text;
  if (minutes < 60) text = `${minutes} min`;
  else if (minutes < 60 * 24) text = `${Math.round(minutes / 60)} h`;
  else {
    const days = Math.round(minutes / (60 * 24));
    text = `${days} day${days === 1 ? "" : "s"}`;
  }

  return diff >= 0 ? `Due in ${text}` : `Overdue by ${text}`;
}

// Converts a date to the format a <input type="datetime-local"> expects (in the user's own timezone)
export function toLocalInputValue(value) {
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}