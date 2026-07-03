import React, { useState } from "react";
import { inviteCandidate } from "../api/api.js";

export default function InviteModal({ candidateId, jobs, defaultJobId, onClose }) {
  const [jobId, setJobId] = useState(defaultJobId || "");
  const [datetime, setDatetime] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleSend = async () => {
    if (!jobId) return setError("Select a job description.");
    setError("");
    setSending(true);
    try {
      const { data } = await inviteCandidate(candidateId, {
        job_id: Number(jobId),
        interview_datetime: datetime || undefined,
        message: message || undefined,
      });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || "Could not send the invitation.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-ink/40 px-4" onClick={onClose}>
      <div className="card w-full max-w-lg p-6 shadow-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-4">
          <h2 className="font-display text-lg font-semibold text-ink">Send interview invitation</h2>
          <button onClick={onClose} className="text-muted hover:text-ink text-xl leading-none">
            &times;
          </button>
        </div>

        {!result ? (
          <div className="space-y-3">
            {error && <p className="text-sm text-danger bg-dangerLight rounded-lg px-3 py-2">{error}</p>}

            <div>
              <label className="text-xs font-medium text-muted">Job description</label>
              <select className="input-field mt-1" value={jobId} onChange={(e) => setJobId(e.target.value)}>
                <option value="">Select a job</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-muted">Interview date / time (optional)</label>
              <input
                className="input-field mt-1"
                placeholder="e.g. Thursday, July 10th at 2:00 PM"
                value={datetime}
                onChange={(e) => setDatetime(e.target.value)}
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted">Personal note (optional)</label>
              <textarea
                className="input-field mt-1"
                rows={3}
                placeholder="Add a personal note to include in the email"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <button onClick={handleSend} disabled={sending} className="btn-primary w-full mt-2">
              {sending ? "Sending..." : "Send invitation"}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className={`text-sm rounded-lg px-3 py-2 ${
                result.sent ? "bg-successLight text-success" : "bg-warnLight text-warn"
              }`}
            >
              {result.sent
                ? `Email sent to ${result.to}.`
                : `Dry-run mode — no SMTP server configured. Here's exactly what would be sent to ${result.to}.`}
            </div>
            <div className="border border-line rounded-xl p-4 bg-paper">
              <p className="text-xs text-muted uppercase tracking-wide mb-1">Subject</p>
              <p className="text-sm font-medium text-ink mb-3">{result.subject}</p>
              <p className="text-xs text-muted uppercase tracking-wide mb-1">Body</p>
              <p className="text-sm text-ink whitespace-pre-line">{result.body}</p>
            </div>
            <button onClick={onClose} className="btn-secondary w-full">
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
