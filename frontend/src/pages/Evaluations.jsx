import React, { useEffect, useState } from "react";
import Layout from "../components/Layout.jsx";
import { getEvaluations } from "../api/api.js";

const TYPE_STYLES = {
  match: { label: "Match score", classes: "bg-primary-light text-primary-dark" },
  summary: { label: "Candidate summary", classes: "bg-accent-light text-accent-dark" },
  questions: { label: "Interview questions", classes: "bg-warnLight text-warn" },
  invite: { label: "Interview invitation", classes: "bg-successLight text-success" },
};

export default function Evaluations() {
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getEvaluations({ limit: 100 })
      .then((res) => setEvaluations(res.data.items))
      .finally(() => setLoading(false));
  }, []);

  return (
    <Layout>
      <p className="text-sm text-accent font-semibold uppercase tracking-wide mb-1">Activity log</p>
      <h1 className="font-display text-3xl font-semibold text-ink mb-1">Evaluation History</h1>
      <p className="text-muted text-sm mb-6">Every AI match, summary, question set, and invitation ever generated.</p>

      {loading ? (
        <p className="text-muted text-sm">Loading...</p>
      ) : evaluations.length === 0 ? (
        <div className="card p-12 text-center text-muted text-sm">No evaluations recorded yet.</div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted bg-paper border-b border-line">
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Candidate</th>
                <th className="py-3 px-4 font-medium">Job</th>
                <th className="py-3 px-4 font-medium">Match score</th>
                <th className="py-3 px-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {evaluations.map((ev) => {
                const style = TYPE_STYLES[ev.eval_type] || { label: ev.eval_type, classes: "bg-paper text-muted" };
                return (
                  <tr key={ev.id} className="border-b border-line last:border-0">
                    <td className="py-3 px-4">
                      <span className={`badge ${style.classes}`}>{style.label}</span>
                    </td>
                    <td className="py-3 px-4 text-ink">#{ev.candidate_id}</td>
                    <td className="py-3 px-4 text-muted">{ev.job_id ? `#${ev.job_id}` : "—"}</td>
                    <td className="py-3 px-4 font-mono text-ink">{ev.match_score != null ? `${ev.match_score}%` : "—"}</td>
                    <td className="py-3 px-4 text-muted">{new Date(ev.created_at).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
