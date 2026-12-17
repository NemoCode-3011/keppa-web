import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useFieldArray, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { useCreateJob } from "../api/jobs";
import { share } from "../lib/pi";
import { FEE_PERCENT, LAUNCH_FREE, MAX_STAGES, MIN_JOB_PI, MIN_STAGE_PI, RELEASE_AFTER_DAYS } from "../lib/rules";

// Dates from the date picker look like "2026-12-24"
const today = () => new Date().toISOString().slice(0, 10);
const priceFormat = /^\d+(\.\d{1,2})?$/;

const stageSchema = z.object({
  title: z.string().trim().min(1, "Give this part a name."),
  price: z
    .string()
    .trim()
    .regex(priceFormat, "Use a number.")
    .refine((p) => Number(p) >= MIN_STAGE_PI, `At least ${MIN_STAGE_PI} Pi.`),
  dueDate: z
    .string()
    .min(1, "Pick a date.")
    .refine((d) => d > today(), "Pick a date after today."),
});

const schema = z.object({
  title: z.string().trim().min(1, "Give the job a name."),
  clientName: z.string().trim(),
  stages: z
    .array(stageSchema)
    .min(1)
    .superRefine((stages, ctx) => {
      // Each stage must be due after the one before it
      stages.forEach((stage, i) => {
        const before = stages[i - 1];
        if (before && stage.dueDate && before.dueDate && stage.dueDate <= before.dueDate) {
          ctx.addIssue({ code: "custom", path: [i, "dueDate"], message: `Pick a date after the part before it.` });
        }
      });
    }),
});

type FormValues = z.infer<typeof schema>;
type CreatedJob = { id: string; shareSlug: string; values: FormValues };

const emptyStage = { title: "", price: "", dueDate: "" };

// Add prices in whole cents, so totals never show 89.99999.
// This is only a preview: the backend works out the real amounts itself.
function totalCents(stages: { price: string }[]): number {
  return stages.reduce((sum, s) => {
    const p = s.price.trim();
    return priceFormat.test(p) ? sum + Math.round(Number(p) * 100) : sum;
  }, 0);
}

const showPi = (cents: number) => (cents / 100).toLocaleString("en", { maximumFractionDigits: 2 });
const showDate = (d: string) =>
  d ? new Date(`${d}T00:00`).toLocaleDateString("en", { day: "numeric", month: "short" }) : "";

// Fields sit on the paper, so they're quiet until you tap them
const inputClass =
  "h-11 w-full rounded-btn border border-line bg-white px-3 text-base outline-none focus:border-2 focus:border-ink focus:px-[11px] focus:ring-[3px] focus:ring-lime/60";
const errorClass = "!border-2 !border-fail";
const label = "text-xs font-semibold text-[#4F5F57]";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 text-xs text-fail" role="alert">
      {message}
    </p>
  );
}

export default function NewJob() {
  const [created, setCreated] = useState<CreatedJob | null>(null);
  if (created) return <ReadyToSend job={created} />;
  return <JobForm onCreated={setCreated} />;
}

function JobForm({ onCreated }: { onCreated: (job: CreatedJob) => void }) {
  const createJob = useCreateJob();
  const [openStage, setOpenStage] = useState(0); // the one stage being edited; -1 means none
  const [tooSmall, setTooSmall] = useState(false);

  const { register, control, handleSubmit, trigger, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { title: "", clientName: "", stages: [emptyStage] },
  });
  const { fields, append, remove } = useFieldArray({ control, name: "stages" });
  const stages = useWatch({ control, name: "stages" });
  const clientName = useWatch({ control, name: "clientName" });
  const errors = formState.errors;

  const jobCents = totalCents(stages);
  const feeCents = LAUNCH_FREE ? 0 : Math.round((jobCents * FEE_PERCENT) / 100);
  const belowMinimum = jobCents < MIN_JOB_PI * 100;
  const who = clientName.trim() || "Your client";
  const whoLower = clientName.trim() || "your client";

  // Close a stage only when its fields are filled in properly
  async function finishStage(i: number) {
    const ok = await trigger([`stages.${i}.title`, `stages.${i}.price`, `stages.${i}.dueDate`]);
    if (ok) setOpenStage(-1);
  }

  async function addStage() {
    // Make sure the open stage is done before starting another one
    if (openStage >= 0) {
      const ok = await trigger([
        `stages.${openStage}.title`,
        `stages.${openStage}.price`,
        `stages.${openStage}.dueDate`,
      ]);
      if (!ok) return;
    }
    append(emptyStage, { shouldFocus: false });
    setOpenStage(fields.length);
  }

  function removeStage(i: number) {
    remove(i);
    setOpenStage(-1);
  }

  // If something's wrong, open the first stage that needs fixing so the person can see it
  function onInvalid(errs: FieldErrors<FormValues>) {
    const list = Array.isArray(errs.stages) ? errs.stages : [];
    const first = list.findIndex((s) => s);
    if (first >= 0) setOpenStage(first);
  }

  function onSubmit(values: FormValues) {
    // The whole job has to be worth doing
    if (belowMinimum) {
      setTooSmall(true);
      return;
    }
    createJob.mutate(
      {
        title: values.title,
        clientName: values.clientName,
        stages: values.stages.map((s) => ({
          title: s.title,
          amount: s.price,
          // Due at the end of that day, in the person's own time
          dueAt: new Date(`${s.dueDate}T23:59:00`).toISOString(),
        })),
      },
      { onSuccess: (job) => onCreated({ ...job, values }) },
    );
  }

  // The one line above the button: problems first, then the minimum, then the promise
  const stageErrors = Array.isArray(errors.stages) ? errors.stages : [];
  const hasErrors = Boolean(errors.title) || stageErrors.some(Boolean);
  let note = `${who} pays ${showPi(jobCents + feeCents)} Pi before you start. You get paid for each part when ${whoLower} is happy with it, or automatically ${RELEASE_AFTER_DAYS} days after you send it.`;
  if (hasErrors) note = "Fix the parts marked in red to continue.";
  else if (tooSmall && belowMinimum) note = `Jobs start at ${MIN_JOB_PI} Pi in total. Raise your prices or add a part.`;

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="min-h-dvh bg-[#E9E6DC] pb-48 text-ink">
      <header className="mx-auto flex max-w-md items-center gap-1 px-2 pb-3 pt-3">
        <Link to="/home" className="flex h-11 w-11 items-center justify-center" aria-label="Back to dashboard">
          <ChevronLeft size={24} strokeWidth={1.75} />
        </Link>
        <h1 className="text-lg font-bold">New job</h1>
      </header>

      {/* The receipt */}
      <div className="receipt mx-auto max-w-md px-3">
        <div className="receipt-paper bg-paper px-4 pb-8 pt-5">
          <p className={label}>New job</p>

          <label className="mt-2 block">
            <span className="sr-only">What's the job?</span>
            <input
              {...register("title")}
              placeholder="What's the job?"
              autoFocus
              className={`w-full border-b-2 bg-transparent pb-1 text-[24px] font-extrabold tracking-tight outline-none font-stretch-110% placeholder:text-[#B5AE9E] focus:border-ink ${
                errors.title ? "border-fail" : "border-transparent"
              }`}
            />
            <FieldError message={errors.title?.message} />
          </label>

          <label className="mt-2 flex items-center gap-2 text-sm text-[#5A6B62]">
            Client:
            <input
              {...register("clientName")}
              placeholder="Their name (just for you)"
              className="flex-1 border-b border-transparent bg-transparent py-1 font-semibold text-ink outline-none placeholder:font-normal placeholder:text-[#B5AE9E] focus:border-ink"
            />
          </label>

          <div className="my-4 border-t-[1.5px] border-dashed border-[#CFC8B8]" />

          {/* Stages: finished ones are lines on the receipt, the open one is a small form */}
          <div className="space-y-1">
            {fields.map((field, i) => {
              const e = errors.stages?.[i];
              const s = stages[i] ?? emptyStage;

              if (openStage !== i) {
                return (
                  <button
                    key={field.id}
                    type="button"
                    onClick={() => setOpenStage(i)}
                    className="flex w-full items-baseline justify-between py-1.5 text-left"
                  >
                    <span>
                      <span className="mr-2 text-xs font-bold text-[#4F5F57] tabular-nums">{i + 1}</span>
                      <span className="font-semibold">{s.title || "Untitled part"}</span>
                      <span className={`block pl-7 text-xs ${e ? "text-fail" : "text-[#6B7A72]"}`}>
                        {e ? "Needs fixing. Tap to edit." : `Due ${showDate(s.dueDate)}`}
                      </span>
                    </span>
                    <span className="tabular-nums text-sm">{s.price || "0"} Pi</span>
                  </button>
                );
              }

              return (
                <div key={field.id} className="-mx-1 rounded-card border border-line bg-white/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className={label}>{i + 1} of {fields.length}</span>
                    {fields.length > 1 && (
                      <button type="button" onClick={() => removeStage(i)} className="h-8 text-sm text-[#5A6B62] underline">
                        Remove
                      </button>
                    )}
                  </div>

                  <label className="mt-1 block">
                    <span className="sr-only">What you'll deliver</span>
                    <input
                      {...register(`stages.${i}.title`)}
                      placeholder="What is this part? e.g. Logo"
                      className={`${inputClass} ${e?.title ? errorClass : ""}`}
                    />
                    <FieldError message={e?.title?.message} />
                  </label>

                  <div className="mt-2 flex gap-2">
                    <label className="block flex-1">
                      <span className={label}>Price (Pi)</span>
                      <input
                        {...register(`stages.${i}.price`)}
                        inputMode="decimal"
                        placeholder="0"
                        className={`${inputClass} mt-1 tabular-nums ${e?.price ? errorClass : ""}`}
                      />
                      <FieldError message={e?.price?.message} />
                    </label>
                    <label className="block flex-1">
                      <span className={label}>Due by</span>
                      <input
                        {...register(`stages.${i}.dueDate`)}
                        type="date"
                        min={today()}
                        className={`${inputClass} mt-1 ${e?.dueDate ? errorClass : ""}`}
                      />
                      <FieldError message={e?.dueDate?.message} />
                    </label>
                  </div>

                  <div className="mt-2 text-right">
                    <button type="button" onClick={() => finishStage(i)} className="h-9 px-1 text-sm font-bold underline">
                      Done
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {fields.length < MAX_STAGES && (
            <button type="button" onClick={addStage} className="mt-2 h-10 text-sm font-bold">
              + Add another part
            </button>
          )}

          <div className="my-4 border-t-[1.5px] border-dashed border-[#CFC8B8]" />

          {/* The bill. The fee is always shown before anyone pays. */}
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-[#5A6B62]">
              <span>Work</span>
              <span className="tabular-nums">{showPi(jobCents)} Pi</span>
            </div>
            <div className="flex justify-between text-[#5A6B62]">
              <span>
                Keppa fee <span className="text-xs">{LAUNCH_FREE ? "(free while we launch)" : `(${FEE_PERCENT}%)`}</span>
              </span>
              <span className="tabular-nums">{showPi(feeCents)} Pi</span>
            </div>
            <div className="flex justify-between pt-1 text-base font-extrabold">
              <span>{who} pays</span>
              <span className="tabular-nums">{showPi(jobCents + feeCents)} Pi</span>
            </div>
          </div>
        </div>
      </div>

      {/* Pinned button, with one line that says exactly what happens */}
      <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-[#E9E6DC]">
        <div className="mx-auto max-w-md px-4 pb-5 pt-3">
          <p
            className={`mb-2.5 text-center text-xs leading-snug ${hasErrors || (tooSmall && belowMinimum) ? "text-fail" : "text-[#5A6B62]"}`}
            aria-live="polite"
          >
            {note}
          </p>
          <button
            type="submit"
            disabled={createJob.isPending}
            className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
          >
            {createJob.isPending ? "Creating…" : "Create job"}
          </button>
          {createJob.error && (
            <p className="mt-2 text-center text-sm text-fail" role="alert">
              {createJob.error.message}
            </p>
          )}
        </div>
      </footer>
    </form>
  );
}

// After creating: the same receipt, stamped, with sharing right here
function ReadyToSend({ job }: { job: CreatedJob }) {
  const navigate = useNavigate();
  const { values } = job;
  const who = values.clientName.trim() || "your client";
  const link = `${window.location.origin}/j/${job.shareSlug}`;
  const cents = totalCents(values.stages);
  const feeCents = LAUNCH_FREE ? 0 : Math.round((cents * FEE_PERCENT) / 100);
  const message = `${values.title}: you can pay for this job on Keppa. Your money stays safe with Keppa, and I only get paid for each part when you're happy with it. ${link}`;

  async function handleShare() {
    try {
      const how = await share(values.title, message);
      if (how === "copied") toast("Link copied. Paste it to " + who + ".");
    } catch {
      toast("Couldn't open sharing. Use Copy link instead.");
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(link);
      toast("Link copied");
    } catch {
      toast("Couldn't copy. Long-press the link to copy it.");
    }
  }

  return (
    <div className="min-h-dvh bg-[#E9E6DC] pb-44 text-ink">
      <header className="mx-auto flex max-w-md items-center gap-1 px-2 pb-3 pt-3">
        <Link to="/home" className="flex h-11 w-11 items-center justify-center" aria-label="Back to dashboard">
          <ChevronLeft size={24} strokeWidth={1.75} />
        </Link>
        <h1 className="text-lg font-bold">Job created</h1>
      </header>

      <div className="receipt mx-auto max-w-md px-3">
        <div className="receipt-paper relative bg-paper px-4 pb-8 pt-5">
          <p className={label}>Job</p>
          <p className="mt-2 pr-24 text-[24px] font-extrabold leading-tight tracking-tight font-stretch-110%">{values.title}</p>
          {values.clientName && <p className="mt-1 text-sm text-[#5A6B62]">Client: <b className="text-ink">{values.clientName}</b></p>}

          <span
            className="stamp-land absolute right-4 top-12 rounded-stamp border-[2.5px] border-ink bg-lime px-2.5 py-1 text-center text-sm font-black leading-tight tracking-[0.1em] font-stretch-110%"
            aria-label="Ready to send"
          >
            READY
            <br />
            TO SEND
          </span>

          <div className="my-4 border-t-[1.5px] border-dashed border-[#CFC8B8]" />

          <div className="space-y-2">
            {values.stages.map((s, i) => (
              <div key={i} className="flex items-baseline justify-between">
                <span>
                  <span className="mr-2 text-xs font-bold text-[#4F5F57] tabular-nums">{i + 1}</span>
                  <span className="font-semibold">{s.title}</span>
                  <span className="block pl-7 text-xs text-[#6B7A72]">Due {showDate(s.dueDate)}</span>
                </span>
                <span className="tabular-nums text-sm">{s.price} Pi</span>
              </div>
            ))}
          </div>

          <div className="my-4 border-t-[1.5px] border-dashed border-[#CFC8B8]" />

          <div className="flex justify-between text-base font-extrabold">
            <span>{values.clientName.trim() || "Your client"} pays</span>
            <span className="tabular-nums">{showPi(cents + feeCents)} Pi</span>
          </div>
        </div>
      </div>

      <p className="mx-auto mt-5 max-w-md px-5 text-sm leading-relaxed text-[#3F5148]">
        Send this link to {who}. Once they pay, the money is safe with Keppa and you can start work.
      </p>
      <p className="mx-auto mt-2 max-w-md break-all px-5 tabular-nums text-xs text-[#6B7A72]">{link}</p>

      <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-[#E9E6DC]">
        <div className="mx-auto max-w-md px-4 pb-5 pt-3">
          <button
            type="button"
            onClick={handleShare}
            className="h-12 w-full rounded-btn bg-ink font-semibold text-paper active:scale-[0.98]"
          >
            Send to {values.clientName.trim() || "your client"}
          </button>
          <div className="mt-2 flex justify-center gap-6">
            <button type="button" onClick={handleCopy} className="h-10 text-sm font-bold underline">
              Copy link
            </button>
            <button type="button" onClick={() => navigate("/home")} className="h-10 text-sm underline">
              Go to dashboard
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}