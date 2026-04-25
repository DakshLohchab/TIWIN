import { useEffect, useState } from "react";
import { Ban, CheckCircle2, Gauge, ShieldAlert, Users } from "lucide-react";
import { endpoints } from "../api/client.js";

const fallbackMetrics = { users: 1280, activeUsers: 927, openReports: 18, matches: 4052, messages: 22910 };

export function AdminPanel() {
  const [metrics, setMetrics] = useState(fallbackMetrics);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    endpoints.adminDashboard().then(({ metrics: loaded }) => setMetrics(loaded)).catch(() => {});
    endpoints.adminUsers().then(({ users: loaded }) => setUsers(loaded)).catch(() =>
      setUsers([
        { _id: "u1", name: "Maya", email: "maya@example.com", status: "active" },
        { _id: "u2", name: "Aarav", email: "aarav@example.com", status: "suspended" }
      ])
    );
    endpoints.adminReports().then(({ reports: loaded }) => setReports(loaded)).catch(() =>
      setReports([
        { _id: "r1", reason: "harassment", status: "open", targetUser: { name: "Demo User", status: "active" } }
      ])
    );
  }, []);

  async function setStatus(userId, status) {
    try {
      await endpoints.adminUserStatus(userId, status);
      setUsers((current) => current.map((user) => (user._id === userId ? { ...user, status } : user)));
      setMessage(`User ${status}`);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function resolve(reportId, action) {
    try {
      await endpoints.adminResolveReport(reportId, { status: "resolved", action });
      setReports((current) => current.map((report) => (report._id === reportId ? { ...report, status: "resolved", action } : report)));
      setMessage("Report resolved");
    } catch (error) {
      setMessage(error.message);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm font-bold uppercase tracking-[0.18em] text-ember-600">Admin</p>
        <h2 className="text-3xl font-black">Safety operations</h2>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          ["Users", metrics.users, Users],
          ["Active", metrics.activeUsers, CheckCircle2],
          ["Reports", metrics.openReports, ShieldAlert],
          ["Matches", metrics.matches, Gauge],
          ["Messages", metrics.messages, Gauge]
        ].map(([label, value, Icon]) => (
          <div key={label} className="panel">
            <Icon className="h-5 w-5 text-lagoon" />
            <p className="mt-3 text-3xl font-black">{value}</p>
            <p className="text-sm text-slate-500 dark:text-white/55">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="panel">
          <h3 className="panel-title">Users</h3>
          <div className="mt-4 space-y-3">
            {users.map((user) => (
              <div key={user._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-100 p-3 dark:bg-white/10">
                <div>
                  <p className="font-bold">{user.name || user.email}</p>
                  <p className="text-sm text-slate-500 dark:text-white/55">{user.status}</p>
                </div>
                <div className="flex gap-2">
                  <button className="small-button" onClick={() => setStatus(user._id, "suspended")}>Suspend</button>
                  <button className="small-button danger" onClick={() => setStatus(user._id, "banned")}>
                    <Ban className="h-3 w-3" />
                    Ban
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="panel">
          <h3 className="panel-title">Reports</h3>
          <div className="mt-4 space-y-3">
            {reports.map((report) => (
              <div key={report._id} className="rounded-2xl bg-slate-100 p-3 dark:bg-white/10">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold">{report.reason}</p>
                    <p className="text-sm text-slate-500 dark:text-white/55">
                      Target: {report.targetUser?.name || "User"} · {report.status}
                    </p>
                  </div>
                  <button className="small-button" onClick={() => resolve(report._id, "warning")}>Warn</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {message && <div className="rounded-2xl bg-lagoon/12 p-4 text-sm font-semibold text-lagoon">{message}</div>}
    </section>
  );
}
