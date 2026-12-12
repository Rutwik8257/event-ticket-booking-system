import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 py-5 text-center text-sm text-slate-500">
        Eventra — Event Ticket Booking System
      </footer>
    </div>
  );
}