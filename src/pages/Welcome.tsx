import { PassportCover } from "../components/welcome/PassportCover";

const steps = [
  "Send your client one link",
  "They pay up front. Keppa holds it.",
  "You get paid stage by stage as you deliver",
];

// Laptop: the pitch on the left, the passport on the right. Phone: just the passport.
export default function Welcome() {
  return (
    <div className="welcome min-h-dvh overflow-hidden bg-ink md:flex md:items-center md:justify-center md:gap-20 md:bg-paper md:p-8">
      <section className="pitch hidden max-w-md md:block">
        <h2 className="text-[44px] font-extrabold leading-[1.02] tracking-tight [font-stretch:118%]">
          No more “I’ll pay you next week.”
        </h2>
        <ol className="mt-8 space-y-4">
          {steps.map((step, i) => (
            <li key={step} className="flex items-center gap-4 text-lg">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-btn bg-ink font-extrabold text-lime">
                {i + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm text-[#5A6B62]">
          Built for Pioneers who work and hire inside the Pi community.
        </p>
      </section>

      <PassportCover />
    </div>
  );
}
