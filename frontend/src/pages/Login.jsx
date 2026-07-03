import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err.response?.data?.detail || "Login failed. Check your credentials.");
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
          <p className="text-muted text-sm mt-1">AI Resume Screening & Interview Assistant</p>
        </div>

        <form onSubmit={handleSubmit} className="card p-8 space-y-4">
          <h2 className="font-display text-lg font-semibold text-ink mb-1">Welcome back</h2>
          <p className="text-sm text-muted mb-3">Sign in to keep screening candidates.</p>

          {error && <p className="text-sm text-danger bg-dangerLight rounded-lg px-3 py-2">{error}</p>}

          <div>
            <label className="text-sm font-medium text-ink">Email</label>
            <input
              type="email"
              required
              className="input-field mt-1"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="hr@company.com"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-ink">Password</label>
            <input
              type="password"
              required
              className="input-field mt-1"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? "Signing in..." : "Sign in"}
          </button>

          <p className="text-sm text-muted text-center pt-2">
            Don't have an account?{" "}
            <Link to="/register" className="text-primary-dark font-medium">
              Create one
            </Link>
          </p>
        </form>

        <p className="text-xs text-faint text-center mt-6">
          Demo login: hr@company.com / ChangeMe123! (after running seed.py)
        </p>
      </div>
    </div>
  );
}
