import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import ScoreDial from "../components/ScoreDial.jsx";
import StreamingText from "../components/StreamingText.jsx";
import InviteModal from "../components/InviteModal.jsx";
import { getCandidate, getJobs, aiMatch, streamQuestions, streamSummary } from "../api/api.js";

export default function CandidateDetail() {
  const { id } = useParams();
  const [candidate, setCandidate] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");

  const [match, setMatch] = useState(null);
  const [questionsText, setQuestionsText] = useState("");
  const [summaryText, setSummaryText] = useState("");
  const [streamingWhich, setStreamingWhich] = useState(""); // "questions" | "summary" | ""
  const [loadingAction, setLoadingAction] = useState("");
  const [error, setError] = useState("");
  const [showInvite, setShowInvite] = useState(false);

  useEffect(() => {
    getCandidate(id).then((res) => setCandidate(res.data));
    getJobs({ limit: 100 }).then((res) => setJobs(res.data.items));
  }, [id]);

  const runMatch = async () => {
    if (!selectedJobId) return setError("Select a job description first.");
    setError("");
    setLoadingAction("match");
    try {
      const { data } = await aiMatch(Number(id), Number(selectedJobId));
      setMatch(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not generate a match score.");
    } finally {
      setLoadingAction("");
    }
  };

  const runQuestions = async () => {
    setError("");
    setQuestionsText("");
    setStreamingWhich("questions");
    try {
      await streamQuestions(Number(id), selectedJobId ? Number(selectedJobId) : undefined, setQuestionsText);
    } catch (err) {
      setError(err.message || "Could not generate interview questions.");
    } finally {
      setStreamingWhich("");
    }
  };

  const runSummary = async () => {
    setError("");
    setSummaryText("");
    setStreamingWhich("summary");
    try {
      await streamSummary(Number(id), selectedJobId ? Number(selectedJobId) : undefined, setSummaryText);
    } catch (err) {
      setError(err.message || "Insufficient information to generate a summary.");
    } finally {
      setStreamingWhich("");
    }
  };

  if (!candidate) {
    return (
      <Layout>
        <p className="text-muted text-sm">Loading candidate...</p>
      </Layout>
    );
  }

  return (
    <Layout>
      <Link to="/candidates" className="text-sm text-muted hover:text-primary-dark">
        ← Back to candidates
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3 mt-3 mb-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">{candidate.name || candidate.resume_filename}</h1>
          <p className="text-muted text-sm mt-1">
            {candidate.email || "No email detected"} {candidate.phone ? `· ${candidate.phone}` : ""}
          </p>
        </div>
        {candidate.email && (
          <button onClick={() => setShowInvite(true)} className="btn-secondary">
            ✉ Send interview invitation
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 space-y-6">
          <div className="card p-5">
            <h2 className="font-display font-semibold text-ink text-sm mb-3">Profile</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-muted uppercase tracking-wide">Skills</dt>
                <dd className="text-ink mt-1">{candidate.skills || "Not detected"}</dd>
              </div>
              <div className="stub-divider pt-3">
                <dt className="text-xs text-muted uppercase tracking-wide">Experience</dt>
                <dd className="text-ink mt-1 whitespace-pre-line">{candidate.experience || "Not detected"}</dd>
              </div>
              <div className="stub-divider pt-3">
                <dt className="text-xs text-muted uppercase tracking-wide">Education</dt>
                <dd className="text-ink mt-1 whitespace-pre-line">{candidate.education || "Not detected"}</dd>
              </div>
              <div className="stub-divider pt-3">
                <dt className="text-xs text-muted uppercase tracking-wide">Years of experience</dt>
                <dd className="text-ink mt-1">{candidate.experience_years ?? "Not detected"}</dd>
              </div>
            </dl>
          </div>

          <div className="card p-5">
            <h2 className="font-display font-semibold text-ink text-sm mb-3">Run AI evaluation</h2>
            <label className="text-xs font-medium text-muted">Job description</label>
            <select className="input-field mt-1 mb-3" value={selectedJobId} onChange={(e) => setSelectedJobId(e.target.value)}>
              <option value="">Select a job (optional for questions/summary)</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>

            {error && <p className="text-xs text-danger mb-3">{error}</p>}

            <div className="space-y-2">
              <button onClick={runMatch} disabled={loadingAction === "match"} className="btn-primary w-full text-sm">
                {loadingAction === "match" ? "Scoring..." : "Calculate match score"}
              </button>
              <button onClick={runQuestions} disabled={streamingWhich === "questions"} className="btn-secondary w-full text-sm">
                {streamingWhich === "questions" ? "Generating..." : "Generate interview questions"}
              </button>
              <button onClick={runSummary} disabled={streamingWhich === "summary"} className="btn-secondary w-full text-sm">
                {streamingWhich === "summary" ? "Summarizing..." : "Generate candidate summary"}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {match && (
            <div className="card p-5">
              <div className="flex items-center gap-4 mb-4">
                <ScoreDial score={match.match_score} size={64} />
                <div>
                  <h2 className="font-display font-semibold text-ink">Match result</h2>
                  <p className="text-xs text-muted">Skill overlap + resume-to-JD semantic similarity</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-muted uppercase tracking-wide mb-1">Strengths</p>
                  <ul className="list-disc list-inside text-ink space-y-1">
                    {match.strengths.map((s, i) => <li key={i}>{s}</li>)}
                  </ul>
                </div>
                <div>
                  <p className="text-xs text-muted uppercase tracking-wide mb-1">Weaknesses</p>
                  <ul className="list-disc list-inside text-ink space-y-1">
                    {match.weaknesses.length ? match.weaknesses.map((w, i) => <li key={i}>{w}</li>) : <li>None identified</li>}
                  </ul>
                </div>
              </div>
              {match.missing_skills.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs text-muted uppercase tracking-wide mb-2">Missing skills</p>
                  <div className="flex flex-wrap gap-2">
                    {match.missing_skills.map((s) => (
                      <span key={s} className="badge bg-dangerLight text-danger">{s}</span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {(summaryText || streamingWhich === "summary") && (
            <div className="card p-5">
              <h2 className="font-display font-semibold text-ink text-sm mb-3">Candidate summary</h2>
              <StreamingText text={summaryText} streaming={streamingWhich === "summary"} />
            </div>
          )}

          {(questionsText || streamingWhich === "questions") && (
            <div className="card p-5">
              <h2 className="font-display font-semibold text-ink text-sm mb-3">Interview questions</h2>
              <StreamingText text={questionsText} streaming={streamingWhich === "questions"} />
            </div>
          )}

          {!match && !summaryText && !questionsText && streamingWhich === "" && (
            <div className="card p-12 text-center text-muted text-sm">
              Run an AI evaluation from the left panel to see results here.
            </div>
          )}
        </div>
      </div>

      {showInvite && (
        <InviteModal
          candidateId={candidate.id}
          jobs={jobs}
          defaultJobId={selectedJobId}
          onClose={() => setShowInvite(false)}
        />
      )}
    </Layout>
  );
}
