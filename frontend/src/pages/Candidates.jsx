import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import { getCandidates, uploadCandidate, deleteCandidate, aiSearch } from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function Candidates() {
  const { isHR } = useAuth();
  const [candidates, setCandidates] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [skillFilter, setSkillFilter] = useState("");
  const [minExp, setMinExp] = useState("");
  const [semanticQuery, setSemanticQuery] = useState("");
  const [semanticResults, setSemanticResults] = useState(null);
  const [searching, setSearching] = useState(false);

  const loadCandidates = async () => {
    setLoading(true);
    try {
      const params = {};
      if (skillFilter) params.skill = skillFilter;
      if (minExp) params.min_experience = minExp;
      const { data } = await getCandidates(params);
      setCandidates(data.items);
      setTotal(data.total);
    } catch {
      setError("Could not load candidates.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCandidates();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      await uploadCandidate(file);
      await loadCandidates();
    } catch (err) {
      setError(err.response?.data?.detail || "Upload failed. Use a PDF or DOCX resume.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this candidate and their resume? This cannot be undone.")) return;
    await deleteCandidate(id);
    loadCandidates();
  };

  const handleSemanticSearch = async (e) => {
    e.preventDefault();
    if (!semanticQuery.trim()) {
      setSemanticResults(null);
      return;
    }
    setSearching(true);
    try {
      const { data } = await aiSearch(semanticQuery);
      setSemanticResults(data.results);
    } finally {
      setSearching(false);
    }
  };

  return (
    <Layout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <p className="text-sm text-accent font-semibold uppercase tracking-wide mb-1">Talent pool</p>
          <h1 className="font-display text-3xl font-semibold text-ink">Candidates</h1>
          <p className="text-muted text-sm mt-1">{total} candidate{total !== 1 ? "s" : ""} on file</p>
        </div>

        <label className="btn-primary cursor-pointer">
          <span>{uploading ? "Uploading..." : "+ Upload resume"}</span>
          <input type="file" accept=".pdf,.docx" className="hidden" onChange={handleUpload} disabled={uploading} />
        </label>
      </div>

      {error && <p className="text-sm text-danger bg-dangerLight rounded-lg px-3 py-2 mb-4">{error}</p>}

      <div className="card p-5 mb-5">
        <h2 className="font-display font-semibold text-ink text-sm mb-1">Semantic search</h2>
        <p className="text-xs text-muted mb-3">Describe the profile you need in plain language.</p>
        <form onSubmit={handleSemanticSearch} className="flex gap-2">
          <input
            className="input-field"
            placeholder="e.g. senior backend engineer with AWS and Kafka experience"
            value={semanticQuery}
            onChange={(e) => setSemanticQuery(e.target.value)}
          />
          <button type="submit" disabled={searching} className="btn-secondary whitespace-nowrap">
            {searching ? "Searching..." : "Search"}
          </button>
        </form>

        {semanticResults && (
          <div className="mt-4 divide-y divide-line">
            {semanticResults.length === 0 && <p className="text-sm text-muted py-2">No close matches found.</p>}
            {semanticResults.map((r) => (
              <Link
                key={r.candidate_id}
                to={`/candidates/${r.candidate_id}`}
                className="flex items-center justify-between text-sm py-2.5 hover:text-primary-dark"
              >
                <span className="text-ink font-medium">{r.name || "Unnamed candidate"}</span>
                <span className="badge bg-primary-light text-primary-dark">{(r.score * 100).toFixed(0)}% relevance</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="card p-5 mb-5 flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs font-medium text-muted">Filter by skill</label>
          <input className="input-field mt-1" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)} placeholder="e.g. python" />
        </div>
        <div>
          <label className="text-xs font-medium text-muted">Min. years experience</label>
          <input
            type="number"
            min="0"
            className="input-field mt-1 w-40"
            value={minExp}
            onChange={(e) => setMinExp(e.target.value)}
          />
        </div>
        <button onClick={loadCandidates} className="btn-secondary">
          Apply filters
        </button>
      </div>

      {loading ? (
        <p className="text-muted text-sm">Loading candidates...</p>
      ) : candidates.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-ink font-medium">No candidates yet</p>
          <p className="text-muted text-sm mt-1">Upload a PDF or DOCX resume to get started.</p>
        </div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted bg-paper border-b border-line">
                <th className="py-3 px-4 font-medium">Name</th>
                <th className="py-3 px-4 font-medium">Email</th>
                <th className="py-3 px-4 font-medium">Skills</th>
                <th className="py-3 px-4 font-medium">Experience</th>
                <th className="py-3 px-4"></th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0 hover:bg-paper/70">
                  <td className="py-3 px-4">
                    <Link to={`/candidates/${c.id}`} className="font-medium text-ink hover:text-primary-dark">
                      {c.name || c.resume_filename}
                    </Link>
                  </td>
                  <td className="py-3 px-4 text-muted">{c.email || "—"}</td>
                  <td className="py-3 px-4 text-muted truncate max-w-xs">{c.skills || "—"}</td>
                  <td className="py-3 px-4 text-muted">{c.experience_years ? `${c.experience_years} yrs` : "—"}</td>
                  <td className="py-3 px-4 text-right">
                    {isHR && (
                      <button onClick={() => handleDelete(c.id)} className="btn-danger-ghost">
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
}
