import React, { useEffect, useState } from "react";
import Layout from "../components/Layout.jsx";
import { getAnalytics } from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";

function StatCard({ label, value, accent }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-medium text-muted uppercase tracking-wide">{label}</p>
      <p className={`font-mono text-3xl font-semibold mt-2 ${accent ? "text-accent" : "text-ink"}`}>{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const { isHR, user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isHR) return;
    getAnalytics()
      .then((res) => setData(res.data))
      .catch(() => setError("No analytics available yet — create a job description and screen a candidate first."));
  }, [isHR]);

  return (
    <Layout>
      <div className="mb-8">
        <p className="text-sm text-accent font-semibold uppercase tracking-wide mb-1">Welcome back</p>
        <h1 className="font-display text-3xl font-semibold text-ink">{user?.full_name?.split(" ")[0]}'s Dashboard</h1>
        <p className="text-muted text-sm mt-2">A quick read on candidates, jobs, and screening activity.</p>
      </div>

      {!isHR && (
        <div className="card p-8 text-center">
          <p className="text-ink font-medium mb-1">Analytics are visible to HR accounts</p>
          <p className="text-muted text-sm">
            As a Recruiter, head to <span className="font-medium text-ink">Candidates</span> to start screening resumes.
          </p>
        </div>
      )}

      {isHR && error && <div className="card p-8 text-center text-muted text-sm">{error}</div>}

      {isHR && data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <StatCard label="Total Candidates" value={data.total_candidates} />
            <StatCard label="Total Job Descriptions" value={data.total_jobs} />
            <StatCard label="Avg. Match Score" value={`${data.average_match_score}%`} accent />
            <StatCard label="Active Screeners" value={data.most_active_users.length} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-6">
              <h2 className="font-display font-semibold text-ink mb-4">Most Requested Skills</h2>
              {data.most_requested_skills.length === 0 && (
                <p className="text-sm text-muted">No job descriptions created yet.</p>
              )}
              <ul className="space-y-2.5">
                {data.most_requested_skills.map((s) => (
                  <li key={s.skill} className="flex items-center justify-between text-sm">
                    <span className="text-ink capitalize">{s.skill}</span>
                    <span className="badge bg-accent-light text-accent-dark">{s.count}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-6">
              <h2 className="font-display font-semibold text-ink mb-4">Recent Candidate Uploads</h2>
              {data.recent_candidates.length === 0 && <p className="text-sm text-muted">No candidates yet.</p>}
              <ul className="space-y-2.5">
                {data.recent_candidates.map((name, i) => (
                  <li key={i} className="text-sm text-ink flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                    {name}
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-6 lg:col-span-2">
              <h2 className="font-display font-semibold text-ink mb-4">Most Active Screeners</h2>
              {data.most_active_users.length === 0 && <p className="text-sm text-muted">No screening activity yet.</p>}
              {data.most_active_users.length > 0 && (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-muted border-b border-line">
                      <th className="py-2 font-medium">Name</th>
                      <th className="py-2 font-medium">Role</th>
                      <th className="py-2 font-medium">AI Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.most_active_users.map((u, i) => (
                      <tr key={i} className="border-b border-line last:border-0">
                        <td className="py-2.5 text-ink">{u.full_name}</td>
                        <td className="py-2.5 text-muted">{u.role}</td>
                        <td className="py-2.5 font-mono text-ink">{u.actions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </Layout>
  );
}
