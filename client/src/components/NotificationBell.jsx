import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import api from "../services/api";
import useAuth from "../hooks/useAuth";
import { dashboardPath } from "../utils/roles";
import timeAgo from "../utils/timeAgo";
import { notificationIcons } from "../utils/notificationIcons";

const POLL_MS = 30 * 1000;

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const base = dashboardPath(user?.role);

  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const ref = useRef(null);

  const refreshCount = useCallback(async () => {
    try {
      const { data } = await api.get("/notifications/unread-count");
      setUnread(data.unreadCount);
    } catch {
      /* try again at the next check */
    }
  }, []);

  // Check for new notifications now, every 30 seconds, and when the tab regains focus
  useEffect(() => {
    refreshCount();
    const timer = setInterval(refreshCount, POLL_MS);
    window.addEventListener("focus", refreshCount);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refreshCount);
    };
  }, [refreshCount]);

  // Close when clicking outside
  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (!next) return;

    setLoading(true);
    try {
      const { data } = await api.get("/notifications", { params: { limit: 8 } });
      setItems(data.notifications);
      setUnread(data.unreadCount);
    } catch {
      /* keep what we had */
    } finally {
      setLoading(false);
    }
  };

  const openItem = async (item) => {
    setOpen(false);
    if (!item.isRead) {
      setItems((list) => list.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
      setUnread((count) => Math.max(0, count - 1));
      try {
        await api.put(`/notifications/${item.id}/read`);
      } catch {
        /* the badge corrects itself at the next check */
      }
    }
    if (item.link) navigate(item.link);
  };

  const markAll = async () => {
    try {
      await api.put("/notifications/read-all");
      setItems((list) => list.map((n) => ({ ...n, isRead: true })));
      setUnread(0);
    } catch {
      /* ignore */
    }
  };

  return (
    <div ref={ref} className="relative">
      <button
        onClick={toggle}
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-haspopup="menu"
        aria-expanded={open}
        className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100"
      >
        <Bell size={22} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="font-semibold text-brand-navy">Notifications</p>
            {unread > 0 && (
              <button onClick={markAll} className="text-xs font-semibold text-brand-royal hover:underline">
                Mark all as read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">Loading...</p>
            ) : items.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">You are all caught up.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((n) => {
                  const Icon = notificationIcons[n.type] || Bell;
                  return (
                    <li key={n.id}>
                      <button
                        onClick={() => openItem(n)}
                        className={`flex w-full gap-3 px-4 py-3 text-left transition hover:bg-slate-50 ${n.isRead ? "" : "bg-blue-50/50"}`}
                      >
                        <span className="mt-0.5 shrink-0 rounded-lg bg-blue-50 p-2 text-brand-royal">
                          <Icon size={16} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-sm ${n.isRead ? "text-slate-700" : "font-semibold text-brand-navy"}`}>
                            {n.title}
                          </span>
                          {n.message && <span className="block truncate text-xs text-slate-500">{n.message}</span>}
                          <span className="block text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                        </span>
                        {!n.isRead && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-brand-royal" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <Link
            to={`${base}/notifications`}
            onClick={() => setOpen(false)}
            className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-brand-royal hover:bg-slate-50"
          >
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}