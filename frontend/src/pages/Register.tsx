import { Ticket } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ErrorMessage } from "../components/common/Feedback";
import { getErrorMessage } from "../services/api";
import { authService } from "../services/auth.service";

export default function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await authService.register({ name, email, password });
      navigate("/login", { replace: true });
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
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
            Join thousands discovering live experiences
          </h2>

          <p className="mt-4 text-indigo-200">
            Create your free account and start booking tickets for the events
            you love — all in one place.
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
          <h1 className="text-2xl font-bold text-slate-800">Create account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Join Eventra and start exploring events
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <ErrorMessage message={error} />

            <label className="block">
              <span className="field-label">Full name</span>
              <input
                className="input-field"
                required
                maxLength={100}
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="field-label">Email address</span>
              <input
                className="input-field"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="field-label">Password</span>
              <input
                className="input-field"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <label className="block">
              <span className="field-label">Confirm password</span>
              <input
                className="input-field"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>

            <button className="btn-primary w-full" disabled={submitting}>
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-indigo-600 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
