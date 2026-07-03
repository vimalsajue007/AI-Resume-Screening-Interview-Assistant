import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import ScoreDial from "../components/ScoreDial.jsx";
import { getLeaderboard } from "../api/api.js";

const RANK_MEDALS = ["🥇", "🥈", "🥉"];

export default function Leaderboard() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getLeaderboard(id)
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load the leaderboard for this job."));
  }, [id]);

  return (
    <Layout>
      <Link to="/jobs" className="text-sm text-muted hover:text-primary-dark">
        ← Back to job descriptions
      </Link>

      <div className="mt-3 mb-6">
        <p className="text-sm text-accent font-semibold uppercase tracking-wide mb-1">Resume ranking</p>
        <h1 className="font-display text-3xl font-semibold text-ink">
          {data ? data.job_title : "Leaderboard"}
        </h1>
        {data && (
          <p className="text-muted text-sm mt-1">
            {data.total_evaluated} candidate{data.total_evaluated !== 1 ? "s" : ""} scored against this role
          </p>
        )}
      </div>

      {error && <div className="card p-8 text-center text-muted text-sm">{error}</div>}

      {data && data.entries.length === 0 && (
        <div className="card p-12 text-center">
          <p className="text-ink font-medium">No candidates scored yet</p>
          <p className="text-muted text-sm mt-1">
            Run "Calculate match score" from a candidate's profile against this job to populate the leaderboard.
          </p>
        </div>
      )}

      {data && data.entries.length > 0 && (
        <div className="space-y-3">
          {data.entries.map((entry, i) => (
            <Link
              to={`/candidates/${entry.candidate_id}`}
              key={entry.candidate_id}
              className="card p-4 flex items-center gap-4 hover:shadow-pop transition-shadow"
            >
              <div className="w-9 text-center font-mono text-lg text-muted shrink-0">
                {i < 3 ? RANK_MEDALS[i] : `#${i + 1}`}
              </div>
              <ScoreDial score={entry.match_score} size={52} />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-ink truncate">{entry.name || "Unnamed candidate"}</p>
                <p className="text-xs text-muted truncate">{entry.email || "No email on file"}</p>
              </div>
              {entry.missing_skills.length > 0 && (
                <div className="hidden sm:flex flex-wrap gap-1.5 max-w-xs justify-end">
                  {entry.missing_skills.slice(0, 3).map((s) => (
                    <span key={s} className="badge bg-dangerLight text-danger">
                      {s}
                    </span>
                  ))}
                </div>
              )}
            </Link>
          ))}
        </div>
      )}
    </Layout>
  );
}
