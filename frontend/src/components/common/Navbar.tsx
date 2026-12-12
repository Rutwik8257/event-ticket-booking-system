import { LogOut, Menu, Ticket, X } from "lucide-react";
import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
import { getErrorMessage } from "../../services/api";
import { ErrorMessage } from "./Feedback";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    setBusy(true);
    setError("");

    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${
      isActive
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:bg-slate-100"
    }`;

  return (
    <header className="border-b border-slate-200 bg-white">
      <nav className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <NavLink
          to="/events"
          className="flex items-center gap-2 text-xl font-bold"
        >
          <Ticket className="text-indigo-600" />
          Eventra
        </NavLink>

        <button
          className="md:hidden"
          aria-label="Toggle navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>

        <div className={`${open ? "flex" : "hidden"} w-full flex-col gap-2 md:flex md:w-auto md:flex-row md:items-center`}>
          <NavLink to="/events" className={linkClass}>
            Explore Events
          </NavLink>

          {user?.role === "user" && (
            <NavLink to="/bookings" className={linkClass}>
              My Bookings
            </NavLink>
          )}

          {user?.role === "admin" && (
            <NavLink to="/admin" className={linkClass}>
              Admin Dashboard
            </NavLink>
          )}

          <span className="px-3 text-sm text-slate-500">
            {user?.name}
          </span>

          <button
            onClick={handleLogout}
            disabled={busy}
            className="btn-secondary"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </nav>

      {error && (
        <div className="mx-auto max-w-7xl px-4 pb-3">
          <ErrorMessage message={error} />
        </div>
      )}
    </header>
  );
}