import { useEffect, useState, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ArrowLeft, Check } from "lucide-react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { SKILLS, useJobPost, usePostJob, useUpdateJob, type JobPost, type Skill } from "../api/jobBoard";
import { JobPostCard } from "../components/jobboard/JobPostCard";
import { share } from "../lib/pi";
import { MIN_JOB_PI } from "../lib/rules";
import { FEE_PERCENT, clientPays } from "../lib/fees";
import { formatPi } from "../lib/format";
import type { User } from "../types/models";

// Dates from the date picker look like "2026-12-24"
const today = () => new Date().toISOString().slice(0, 10);
const priceFormat = /^\d+(\.\d{1,2})?$/;

const schema = z.object({
  title: z.string().trim().min(5, "Say what you need in a few words.").max(80, "Keep it under 80 characters."),
  description: z.string().trim().min(20, "Add a bit more so people know what's involved.").max(1000, "Keep it under 1,000 characters."),
  skill: z.enum(SKILLS, { error: "Pick the closest skill." }),
  budget: z
    .string()
    .trim()
    .regex(priceFormat, "Use a number, like 120.")
    .refine((b) => Number(b) >= MIN_JOB_PI, `Jobs start at ${MIN_JOB_PI} Pi.`),
  deadline: z
    .string()
    .min(1, "Pick a date.")
    .refine((d) => d > today(), "Pick a date after today."),
});

type FormValues = z.infer<typeof schema>;

// What the client would pay for the whole budget, from the one fee rule in lib/fees.ts
function withFee(budget: string): string | null {
  if (!priceFormat.test(budget.trim())) return null;
  return formatPi(clientPays(budget));
}

// For clients: post a job on the board. No parts here; freelancers suggest those when they apply.
// The same form edits a job at /jobs/:id/edit, while it's still open.
export default function PostJob() {
  const { id = "" } = useParams();
  const editing = Boolean(id);
  const navigate = useNavigate();
  const user = useQueryClient().getQueryData<User>(["me"]);
  const clientName = user?.username ?? "you";
  const post = usePostJob();
  const update = useUpdateJob(id);
  const existing = useJobPost(id, user?.username ?? null);
  const saving = post.isPending || update.isPending;
  const [posted, setPosted] = useState<JobPost | null>(null);
  // Fixed when the page opens, so the preview doesn't change on every keystroke
  const [openedAt] = useState(() => Date.now());

  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", description: "", budget: "", deadline: "" },
  });

  // Editing: fill the form with the job as it is now
  const job = existing.data;
  useEffect(() => {
    if (!job) return;
    reset({
      title: job.title,
      description: job.description,
      skill: job.skill,
      budget: String(Number(job.budget)),
      deadline: new Date(job.deadline).toLocaleDateString("en-CA"), // "2026-12-24" in their own time
    });
  }, [job, reset]);

  const values = useWatch({ control });
  const total = withFee(values.budget ?? "");

  // The card freelancers will see, built from whatever has been typed so far
  const preview: JobPost = {
    id: "preview",
    title: values.title?.trim() || "What you need done",
    skill: (values.skill as Skill) ?? "Other",
    budget: total ? String(values.budget) : "0",
    deadline: values.deadline ? `${values.deadline}T23:59:00` : new Date(openedAt + 7 * 86_400_000).toISOString(),
    postedAt: new Date(openedAt).toISOString(),
    applicants: 0,
    client: { username: clientName, paidJobs: 0 },
  };

  function onSubmit(v: FormValues) {
    const input = {
      title: v.title.trim(),
      description: v.description.trim(),
      skill: v.skill,
      budget: Number(v.budget).toFixed(7),
      // Due at the end of that day, in the person's own time
      deadline: new Date(`${v.deadline}T23:59:00`).toISOString(),
    };
    if (editing) {
      update.mutate(input, {
        onSuccess: () => {
          toast("Job updated");
          navigate(`/jobs/${id}`);
        },
        onError: () => toast("Couldn't save your changes. Try again."),
      });
      return;
    }
    post.mutate(input, { onSuccess: setPosted, onError: () => toast("Couldn't post your job. Try again.") });
  }

  async function shareJob(job: JobPost) {
    const link = `${import.meta.env.VITE_APP_URL ?? window.location.origin}/jobs/${job.id}`;
    const how = await share(job.title, `I'm hiring on Keppa: ${job.title}. Apply here: ${link}`);
    if (how === "copied") toast("Link copied");
  }

  if (posted) return <Posted job={posted} onShare={() => shareJob(posted)} />;
  if (editing && existing.isPending) return <p className="min-h-dvh bg-paper pt-24 text-center text-[#4F5F57]">Opening your job…</p>;
  if (editing && (!job || !job.isMine || !job.open)) {
    return (
      <div className="min-h-dvh bg-paper px-6 pt-24 text-center text-ink">
        <p className="text-lg font-bold">{job?.isMine ? "This job can't be changed now." : "Couldn't open this job."}</p>
        {job?.isMine && <p className="mt-2 text-sm text-[#4F5F57]">Jobs can only be edited while they're open.</p>}
        <Link to={job ? `/jobs/${job.id}` : "/home"} className="mt-4 inline-flex h-11 items-center rounded-full bg-ink px-5 text-sm font-semibold text-paper">
          Back
        </Link>
      </div>
    );
  }

  const skill = values.skill;
  const note = (
    <div className="text-[13px] leading-relaxed text-[#3F5148]">
      <p className="font-semibold text-ink">It's free to post a job.</p>
      <p>
        You only pay once you hire someone.
        {total && ` This job would cost ${total} Pi in total, including Keppa's ${FEE_PERCENT}% fee.`}
      </p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="min-h-dvh bg-paper pb-44 text-ink lg:pb-16">
      <div className="mx-auto max-w-md px-4 pt-4 lg:grid lg:max-w-5xl lg:grid-cols-[1fr_380px] lg:gap-14 lg:px-10 lg:pt-12">
        <div>
          <Link to={editing ? `/jobs/${id}` : "/home"} className="inline-flex items-center gap-1.5 text-[13px] text-[#4F5F57]">
            <ArrowLeft size={15} aria-hidden /> {editing ? "Back to the job" : "Home"}
          </Link>
          <h1 className="mt-3 text-[44px] font-extrabold uppercase leading-[0.9] font-stretch-[62%] lg:text-[72px]">
            {editing ? "Edit job" : "Post a job"}
          </h1>
          {editing && job && job.applicants > 0 && (
            <p className="mt-2 text-[13px] text-[#4F5F57]">
              {job.applicants} {job.applicants === 1 ? "person has" : "people have"} applied. Their proposals stay as they sent them.
            </p>
          )}

          <Field label="What do you need done?" error={errors.title?.message}>
            <input {...register("title")} placeholder="A logo for my bakery" className={inputClass} maxLength={80} />
          </Field>

          <Field label="Tell them more" error={errors.description?.message}>
            <textarea
              {...register("description")}
              rows={4}
              maxLength={1000}
              placeholder="What it's for, what you'll send them, anything that helps"
              className={`${inputClass} resize-none leading-relaxed`}
            />
          </Field>

          <Field label="Skill" error={errors.skill?.message} group>
            <div className="flex flex-wrap gap-1.5">
              {SKILLS.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={skill === s}
                  onClick={() => setValue("skill", s, { shouldValidate: true })}
                  className={`rounded-full px-3 py-1.5 text-xs lg:text-sm ${
                    skill === s ? "bg-ink font-semibold text-lime" : "border border-ink"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-2.5">
            <Field label="Your budget" error={errors.budget?.message}>
              <div className={`${inputClass} flex items-center gap-2`}>
                <input {...register("budget")} inputMode="decimal" placeholder="900" className="w-full bg-transparent outline-none" />
                <span className="text-[#6F7C75]">Pi</span>
              </div>
            </Field>
            <Field label="Needed by" error={errors.deadline?.message}>
              <input type="date" {...register("deadline")} min={today()} className={inputClass} />
            </Field>
          </div>
          {!errors.budget && <p className="mt-1.5 text-xs text-[#6F7C75]">Freelancers can suggest their own price.</p>}

          {/* Laptop: the note and button sit under the form */}
          <div className="mt-8 hidden space-y-4 lg:block">
            {note}
            <SubmitButton pending={saving} editing={editing} />
          </div>
        </div>

        <aside className="mt-6 lg:sticky lg:top-12 lg:mt-24 lg:self-start">
          <div className="rounded-[20px] border-[1.5px] border-dashed border-[#B9B2A2] p-2.5">
            <p className="mb-2 ml-1 text-[11px] text-[#6F7C75]">How freelancers will see it</p>
            <JobPostCard post={preview} preview />
          </div>
        </aside>
      </div>

      {/* Phone: always in reach, whatever the scroll */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-paper px-4 pb-[max(14px,env(safe-area-inset-bottom))] pt-3 lg:hidden">
        <div className="mx-auto max-w-md space-y-3">
          {note}
          <SubmitButton pending={saving} editing={editing} />
        </div>
      </div>
    </form>
  );
}

const inputClass =
  "w-full rounded-xl bg-white px-3.5 py-3 text-[15px] outline-none ring-2 ring-transparent placeholder:text-[#8A958F] focus-within:ring-ink";

// group: for a set of buttons, which can't sit inside a <label> (a tap on the label would press the first one)
function Field({ label, error, group = false, children }: { label: string; error?: string; group?: boolean; children: ReactNode }) {
  const Wrap = group ? "div" : "label";
  return (
    <Wrap className="mt-4 block" {...(group ? { role: "group", "aria-label": label } : {})}>
      <span className="text-[13px] font-semibold">{label}</span>
      <div className="mt-1.5">{children}</div>
      {error && <span className="mt-1 block text-xs text-fail">{error}</span>}
    </Wrap>
  );
}

function SubmitButton({ pending, editing }: { pending: boolean; editing: boolean }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="h-[52px] w-full rounded-full bg-ink text-[15px] font-bold text-paper active:scale-[0.99] disabled:opacity-70"
    >
      {pending ? "Saving…" : editing ? "Save changes" : "Post job"}
    </button>
  );
}

function Posted({ job, onShare }: { job: JobPost; onShare: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper px-4 pb-10 pt-16 text-ink">
      <div className="mx-auto w-full max-w-md">
        <span className="flex size-14 items-center justify-center rounded-full bg-lime">
          <Check size={28} strokeWidth={3} aria-hidden />
        </span>
        <h1 className="mt-6 text-[44px] font-extrabold uppercase leading-[0.9] font-stretch-[62%]">Your job is live</h1>
        <p className="mt-3 text-[15px] text-[#3F5148]">We'll tell you when someone applies.</p>
        <div className="mt-6">
          <JobPostCard post={job} />
        </div>
        <div className="mt-6 flex gap-2.5">
          <Link to="/jobs" className="flex h-12 flex-1 items-center justify-center rounded-full bg-ink font-semibold text-paper">
            View on the board
          </Link>
          <button type="button" onClick={onShare} className="h-12 flex-1 rounded-full border-[1.5px] border-ink font-semibold">
            Share
          </button>
        </div>
      </div>
    </div>
  );
}
