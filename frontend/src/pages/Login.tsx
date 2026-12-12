import { Ticket } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { ErrorMessage } from "../components/common/Feedback";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../services/api";

export default function Login() {
  const { login, user, loading, error: sessionError } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const user = await login({ email, password });
      navigate(user.role === "admin" ? "/admin" : "/events", { replace: true });
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="p-10">Loading...</p>;

  if (user) {
    return (
      <Navigate to={user.role === "admin" ? "/admin" : "/events"} replace />
    );
  }

  return (
    <main className="flex min-h-screen">
      {/* Left — branding panel */}
      <div className="relative hidden flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-800 to-purple-700 p-12 text-white lg:flex lg:w-1/2">
        <div className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute -bottom-24 -left-12 h-96 w-96 rounded-full bg-white/5" />

        <div className="relative z-10 max-w-sm text-center">
          <div className="mb-6 flex items-center justify-center gap-3">
            <Ticket size={40} className="text-indigo-300" />
            <span className="text-4xl font-extrabold tracking-tight">
              Eventra
            </span>
          </div>

          <h2 className="text-2xl font-bold leading-snug">
            Your gateway to unforgettable experiences
          </h2>

          <p className="mt-4 text-indigo-200">
            Concerts, tech talks, festivals &amp; more — discover what's
            happening and grab your seats before they're gone.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {["🎵 Music", "💻 Tech", "🏟️ Sports", "🎭 Arts", "😂 Comedy"].map(
              (cat) => (
                <span
                  key={cat}
                  className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-medium"
                >
                  {cat}
                </span>
              )
            )}
          </div>
        </div>
      </div>

      {/* Right — form panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-slate-50 p-6">
        {/* mobile logo */}
        <div className="mb-8 flex items-center gap-2 lg:hidden">
          <Ticket size={28} className="text-indigo-600" />
          <span className="text-2xl font-extrabold text-indigo-700">
            Eventra
          </span>
        </div>

        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold text-slate-800">Welcome back</h1>
          <p className="mt-1 text-sm text-slate-500">
            Sign in to continue to Eventra
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <ErrorMessage message={error || sessionError} />

            <label className="block">
              <span className="field-label">Email address</span>
              <input
                className="input-field"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="field-label">Password</span>
              <input
                className="input-field"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <button className="btn-primary w-full" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            New here?{" "}
            <Link to="/register" className="font-medium text-indigo-600 hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
