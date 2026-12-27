import { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Code, Ellipsis, Megaphone, Palette, PenLine, Video, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { SKILLS, type Skill } from "../api/jobBoard";
import { useSaveProfile } from "../api/profile";
import type { User } from "../types/models";

// What each skill covers, so people know where they fit
const SKILL_INFO: Record<Skill, { hint: string; Icon: LucideIcon }> = {
  Design: { hint: "Logos, flyers, UI", Icon: Palette },
  Writing: { hint: "Posts, scripts, copy", Icon: PenLine },
  Code: { hint: "Sites, apps, fixes", Icon: Code },
  Video: { hint: "Edits, ads, reels", Icon: Video },
  Marketing: { hint: "Social media, ads", Icon: Megaphone },
  Other: { hint: "Tell us what you do", Icon: Ellipsis },
};

// Shown once, right after someone's very first sign-in.
// Step 1: find work or hire. Step 2 (find work only): pick your skills.
export default function Start() {
  const navigate = useNavigate();
  const user = useQueryClient().getQueryData<User>(["me"]);
  const save = useSaveProfile();
  const [step, setStep] = useState<"choose" | "skills">("choose");
  const [picked, setPicked] = useState<Skill[]>([]);
  const [otherSkill, setOtherSkill] = useState("");

  function hire() {
    save.mutate({ mode: "hiring" }, { onSuccess: () => navigate("/jobs/new", { replace: true }), onError: failed });
  }

  function toggle(skill: Skill) {
    setPicked((now) => (now.includes(skill) ? now.filter((s) => s !== skill) : [...now, skill]));
  }

  function showJobs() {
    const skills = picked;
    save.mutate(
      { mode: "working", skills, otherSkill: skills.includes("Other") ? otherSkill.trim() : "" },
      { onSuccess: () => navigate("/jobs", { replace: true }), onError: failed },
    );
  }

  function failed() {
    toast("Couldn't save that. Try again.");
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <div className="mx-auto max-w-md px-4 pb-10 pt-[22px] lg:max-w-xl lg:pt-20">
        {step === "choose" ? (
          <>
            <p className="text-[13px] text-[#4F5F57]">Welcome, {user?.username}</p>
            <h1 className="mt-2 text-[44px] font-extrabold uppercase leading-[0.9] font-stretch-[62%] lg:text-[72px]">
              How will you
              <br />
              use Keppa?
            </h1>

            <button
              type="button"
              onClick={() => setStep("skills")}
              className="mt-6 flex w-full items-center justify-between gap-4 rounded-[20px] bg-ink p-[18px] text-left text-paper active:scale-[0.99]"
            >
              <span>
                <span className="block text-[20px] font-bold leading-tight">I'm a freelancer, looking for work</span>
                <span className="mt-1 block text-[13px] leading-snug text-[#C9D6CF]">
                  Apply to jobs. Get paid as each part is approved.
                </span>
              </span>
              <span className="flex size-[42px] shrink-0 items-center justify-center rounded-full bg-lime text-ink">
                <ArrowRight size={20} aria-hidden />
              </span>
            </button>

            <button
              type="button"
              onClick={hire}
              disabled={save.isPending}
              className="mt-2.5 flex w-full items-center justify-between gap-4 rounded-[20px] bg-white p-[18px] text-left active:scale-[0.99]"
            >
              <span>
                <span className="block text-[20px] font-bold leading-tight">I'm a client, hiring for a project</span>
                <span className="mt-1 block text-[13px] leading-snug text-[#4F5F57]">
                  Post a job. Pay only for work you approve.
                </span>
              </span>
              <span className="flex size-[42px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-ink">
                <ArrowRight size={20} aria-hidden />
              </span>
            </button>

            <p className="mt-[18px] text-center text-xs text-[#6F7C75]">Pick one to start. You can do both.</p>
          </>
        ) : (
          <>
            <button type="button" onClick={() => setStep("choose")} className="flex items-center gap-1.5 text-[13px] text-[#4F5F57]">
              <ArrowLeft size={15} aria-hidden /> Back
            </button>
            <h1 className="mt-3.5 text-[44px] font-extrabold uppercase leading-[0.9] font-stretch-[62%] lg:text-[72px]">
              What do
              <br />
              you do?
            </h1>
            <p className="mt-2 text-[13px] text-[#4F5F57]">Pick one or more. We'll show you those jobs first.</p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-3">
              {SKILLS.map((skill) => {
                const on = picked.includes(skill);
                const { hint, Icon } = SKILL_INFO[skill];
                return (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => toggle(skill)}
                    aria-pressed={on}
                    className={`relative rounded-[18px] px-3.5 py-4 text-left ring-2 transition-colors ${
                      on ? "bg-ink text-paper ring-lime" : "bg-white ring-transparent"
                    }`}
                  >
                    {on && (
                      <span className="absolute right-2.5 top-2.5 flex size-[22px] items-center justify-center rounded-full bg-lime text-ink">
                        <Check size={14} strokeWidth={3} aria-hidden />
                      </span>
                    )}
                    <Icon size={24} className={on ? "text-lime" : ""} aria-hidden />
                    <span className="mt-[18px] block text-[17px] font-bold">{skill}</span>
                    <span className={`mt-0.5 block text-xs ${on ? "text-[#C9D6CF]" : "text-[#6F7C75]"}`}>{hint}</span>
                  </button>
                );
              })}
            </div>

            {picked.includes("Other") && (
              <label className="mt-3 block">
                <span className="text-[13px] font-semibold">What do you do?</span>
                <input
                  value={otherSkill}
                  onChange={(e) => setOtherSkill(e.target.value)}
                  maxLength={60}
                  autoFocus
                  placeholder="e.g. translation, voice-overs"
                  className="mt-1.5 w-full rounded-xl bg-white px-3.5 py-3 text-sm outline-none ring-2 ring-transparent focus:ring-ink"
                />
              </label>
            )}

            <button
              type="button"
              onClick={showJobs}
              disabled={save.isPending}
              className="mt-[22px] h-[52px] w-full rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99] disabled:opacity-70"
            >
              {save.isPending ? "One moment…" : "Show me jobs"}
            </button>
            <p className="mt-3 text-center text-xs text-[#6F7C75]">Change these any time in your profile.</p>
          </>
        )}
      </div>
    </div>
  );
}
