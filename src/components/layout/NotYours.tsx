import { Link } from "react-router";

// Shown when someone opens a page that belongs to another person, for example
// proposals for a job they didn't post. The backend refuses these too; this just explains it.
export function NotYours({ what }: { what: string }) {
  return (
    <div className="min-h-dvh bg-paper px-6 pt-24 text-center text-ink">
      <p className="text-lg font-bold">Only {what} can see this.</p>
      <Link to="/home" className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper">
        Back to Home
      </Link>
    </div>
  );
}
