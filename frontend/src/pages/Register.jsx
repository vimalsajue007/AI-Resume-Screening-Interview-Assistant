import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", password: "", role: "Recruiter" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
      setSuccess(true);
      setTimeout(() => navigate("/login"), 1200);
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <svg width="44" height="44" viewBox="0 0 30 30" fill="none" className="mx-auto mb-3">
            <circle cx="15" cy="15" r="13" stroke="#7C3AED" strokeWidth="2.2" />
            <path d="M15 7v8l6 3.5" stroke="#C026D3" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h1 className="font-display text-2xl font-semibold text-ink">HireLens</h1>
          <p className="text-muted text-sm mt-1">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-8 space-y-4">
          {error && <p className="text-sm text-danger bg-dangerLight rounded-lg px-3 py-2">{error}</p>}
          {success && (
            <p className="text-sm text-success bg-successLight rounded-lg px-3 py-2">
              Account created. Redirecting to login...
            </p>
          )}

          <div>
            <label className="text-sm font-medium text-ink">Full name</label>
            <input
              name="full_name"
              required
              className="input-field mt-1"
              value={form.full_name}
              onChange={handleChange}
              placeholder="Jane Doe"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-ink">Email</label>
            <input
              type="email"
              name="email"
              required
              className="input-field mt-1"
              value={form.email}
              onChange={handleChange}
              placeholder="you@company.com"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-ink">Password</label>
            <input
              type="password"
              name="password"
              required
              minLength={6}
              className="input-field mt-1"
              value={form.password}
              onChange={handleChange}
              placeholder="At least 6 characters"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-ink">Role</label>
            <select name="role" className="input-field mt-1" value={form.role} onChange={handleChange}>
              <option value="Recruiter">Recruiter</option>
              <option value="HR">HR</option>
            </select>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? "Creating account..." : "Create account"}
          </button>

          <p className="text-sm text-muted text-center pt-2">
            Already have an account?{" "}
            <Link to="/login" className="text-primary-dark font-medium">
              Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
