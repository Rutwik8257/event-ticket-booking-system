import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
      <h1 className="text-6xl font-bold text-indigo-600">404</h1>
      <p className="text-xl font-semibold">Page not found</p>

      <Link to="/events" className="btn-primary">
        Back to events
      </Link>
    </div>
  );
}