import { Link } from "react-router";
import { Logo } from "../components/ui/Logo";

// For links that lead nowhere: say so plainly and offer a way back
export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[#E9E6DC] px-6 text-center text-ink">
      <Logo size={44} />
      <h1 className="mt-6 text-2xl font-extrabold">This page doesn't exist.</h1>
      <p className="mt-2 max-w-xs text-[15px] text-[#4F5F57]">
        The link may be wrong or out of date. If someone sent it to you, ask them for it again.
      </p>
      <Link to="/" className="mt-6 flex h-12 items-center rounded-full bg-ink px-7 font-semibold text-paper">
        Go to Keppa
      </Link>
    </div>
  );
}