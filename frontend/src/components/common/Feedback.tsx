import { LoaderCircle } from "lucide-react";

export function Loading({
  message = "Loading...",
}: {
  message?: string;
}) {
  return (
    <div className="flex justify-center gap-3 py-12 text-slate-500">
      <LoaderCircle className="animate-spin" size={20} />
      {message}
    </div>
  );
}

export function ErrorMessage({
  message,
}: {
  message: string;
}) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
    >
      {message}
    </div>
  );
}

export function SuccessMessage({
  message,
}: {
  message: string;
}) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700"
    >
      {message}
    </div>
  );
}

export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="panel py-12 text-center">
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-slate-500">
        {message}
      </p>
    </div>
  );
}