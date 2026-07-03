import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout.jsx";
import { getJobs, createJob, updateJob, deleteJob } from "../api/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const EMPTY_FORM = {
  title: "",
  required_skills: "",
  experience_requirement: "",
  location: "",
  employment_type: "Full-time",
  description: "",
};

export default function Jobs() {
  const { isHR } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const load = async () => {
    const { data } = await getJobs({ limit: 100 });
    setJobs(data.items);
  };

  useEffect(() => {
    load();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      if (editingId) {
        await updateJob(editingId, form);
      } else {
        await createJob(form);
      }
      resetForm();
      load();
    } catch (err) {
      setError(err.response?.data?.detail || "Could not save job description.");
    }
  };

  const handleEdit = (job) => {
    setForm({
      title: job.title,
      required_skills: job.required_skills,
      experience_requirement: job.experience_requirement || "",
      location: job.location || "",
      employment_type: job.employment_type || "",
      description: job.description || "",
    });
    setEditingId(job.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this job description?")) return;
    await deleteJob(id);
    load();
  };

  return (
    <Layout>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <p className="text-sm text-accent font-semibold uppercase tracking-wide mb-1">Open roles</p>
          <h1 className="font-display text-3xl font-semibold text-ink">Job Descriptions</h1>
          <p className="text-muted text-sm mt-1">{jobs.length} open role{jobs.length !== 1 ? "s" : ""}</p>
        </div>
        {isHR && (
          <button
            className="btn-primary"
            onClick={() => {
              resetForm();
              setShowForm(true);
            }}
          >
            + New job description
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card p-6 mb-6 space-y-4">
          {error && <p className="text-sm text-danger bg-dangerLight rounded-lg px-3 py-2">{error}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-muted">Job title</label>
              <input name="title" required className="input-field mt-1" value={form.title} onChange={handleChange} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Experience requirement</label>
              <input
                name="experience_requirement"
                className="input-field mt-1"
                placeholder="e.g. 3+ years"
                value={form.experience_requirement}
                onChange={handleChange}
              />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Location</label>
              <input name="location" className="input-field mt-1" value={form.location} onChange={handleChange} />
            </div>
            <div>
              <label className="text-xs font-medium text-muted">Employment type</label>
              <select name="employment_type" className="input-field mt-1" value={form.employment_type} onChange={handleChange}>
                <option>Full-time</option>
                <option>Part-time</option>
                <option>Contract</option>
                <option>Internship</option>
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted">Required skills (comma-separated)</label>
            <input
              name="required_skills"
              required
              className="input-field mt-1"
              placeholder="python, fastapi, react, mysql"
              value={form.required_skills}
              onChange={handleChange}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted">Job description content</label>
            <textarea
              name="description"
              rows={4}
              className="input-field mt-1"
              value={form.description}
              onChange={handleChange}
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">
              {editingId ? "Save changes" : "Create job description"}
            </button>
            <button type="button" className="btn-secondary" onClick={resetForm}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {jobs.map((job) => (
          <div key={job.id} className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display font-semibold text-ink">{job.title}</h2>
              {isHR && (
                <div className="flex gap-3 text-xs shrink-0">
                  <button onClick={() => handleEdit(job)} className="text-primary-dark font-semibold hover:underline">
                    Edit
                  </button>
                  <button onClick={() => handleDelete(job.id)} className="btn-danger-ghost">
                    Delete
                  </button>
                </div>
              )}
            </div>
            <p className="text-xs text-muted mt-1">
              {job.location || "Remote"} · {job.employment_type || "Full-time"} · {job.experience_requirement || "Any experience"}
            </p>
            <p className="text-sm text-ink mt-3">{job.description}</p>
            <div className="flex flex-wrap gap-2 mt-3">
              {job.required_skills.split(",").map((s, i) => (
                <span key={i} className="badge bg-primary-light text-primary-dark">
                  {s.trim()}
                </span>
              ))}
            </div>
            <div className="stub-divider mt-4 pt-3">
              <Link to={`/jobs/${job.id}/leaderboard`} className="text-sm font-medium text-accent hover:text-accent-dark">
                🏆 View resume ranking leaderboard →
              </Link>
            </div>
          </div>
        ))}
        {jobs.length === 0 && (
          <div className="card p-12 text-center text-muted text-sm col-span-2">No job descriptions yet.</div>
        )}
      </div>
    </Layout>
  );
}
