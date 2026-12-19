import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import getErrorMessage from "../../utils/getErrorMessage";
import timeAgo from "../../utils/timeAgo";
import { notificationIcons } from "../../utils/notificationIcons";
import Pagination from "../../components/Pagination";

const PAGE_SIZE = 15;

export default function Notifications() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState({ notifications: [], unreadCount: 0, total: 0, pages: 1 });
  const [status, setStatus] = useState({ loading: true, error: "" });

  useEffect(() => {
    let cancelled = false;
    api
      .get("/notifications", { params: { page, limit: PAGE_SIZE } })
      .then(({ data: res }) => {
        if (cancelled) return;
        setData(res);
        setStatus({ loading: false, error: "" });
      })
      .catch((err) => {
        if (!cancelled) setStatus({ loading: false, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [page, refreshKey]);

  const openItem = async (item) => {
    if (!item.isRead) {
      try {
        await api.put(`/notifications/${item.id}/read`);
      } catch {
        /* open the page anyway */
      }
    }
    if (item.link) navigate(item.link);
    else setRefreshKey((k) => k + 1);
  };

  const markAll = async () => {
    try {
      await api.put("/notifications/read-all");
      setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async (item) => {
    try {
      await api.delete(`/notifications/${item.id}`);
      if (data.notifications.length === 1 && page > 1) setPage(page - 1);
      else setRefreshKey((k) => k + 1);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-brand-navy">Notifications</h1>
          <p className="mt-1 text-slate-600">{data.unreadCount} unread</p>
        </div>
        {data.unreadCount > 0 && (
          <button onClick={markAll} className="text-sm font-semibold text-brand-royal hover:underline">
            Mark all as read
          </button>
        )}
      </div>

      {status.error && <p className="rounded-xl bg-red-50 p-4 text-center text-red-700">{status.error}</p>}

      {status.loading ? (
        <div className="flex justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-brand-royal" />
        </div>
      ) : data.notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Bell className="mx-auto text-slate-300" size={36} />
          <p className="mt-3 font-semibold text-brand-navy">No notifications yet.</p>
          <p className="text-sm text-slate-500">Updates about your courses will show up here.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <ul className="divide-y divide-slate-100">
            {data.notifications.map((n) => {
              const Icon = notificationIcons[n.type] || Bell;
              return (
                <li key={n.id} className={`flex items-center gap-3 px-5 py-4 ${n.isRead ? "" : "bg-blue-50/50"}`}>
                  <button onClick={() => openItem(n)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <span className="shrink-0 rounded-xl bg-blue-50 p-2.5 text-brand-royal">
                      <Icon size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block ${n.isRead ? "text-slate-700" : "font-semibold text-brand-navy"}`}>{n.title}</span>
                      {n.message && <span className="block text-sm text-slate-500">{n.message}</span>}
                      <span className="block text-xs text-slate-400">{timeAgo(n.createdAt)}</span>
                    </span>
                    {!n.isRead && <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-brand-royal" aria-label="Unread" />}
                  </button>
                  <button
                    onClick={() => remove(n)}
                    aria-label={`Delete notification: ${n.title}`}
                    title="Delete"
                    className="shrink-0 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={17} />
                  </button>
                </li>
              );
            })}
          </ul>
          <Pagination page={page} pages={data.pages} total={data.total} onChange={setPage} />
        </div>
      )}
    </div>
  );
}