import { useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { Sheet } from "../ui/Sheet";
import { SKILLS, type Skill } from "../../api/jobBoard";
import { MAX_SAMPLES, useDeleteSample, useMoveSample, useSaveSample, type WorkSample } from "../../api/passport";
import { cleanLink, linkHost } from "../../lib/links";

const demo = import.meta.env.VITE_USE_MOCKS === "true";

type Props = {
  samples: WorkSample[];
  owner: string;
  // Only on your own passport: the finished jobs a sample can point at, and the edit controls
  linkable?: { id: string; title: string }[];
};

// What a freelancer can do, shown below what Keppa can prove (stamps and reviews).
// Three kinds, decided by Keppa, never by the freelancer:
// - paid: the backend checked the Pi payments of the linked job ("✓ Paid on Keppa")
// - linked: points at a finished Keppa job, payments not checked (only happens in the demo)
// - shared: anything else ("Shared by @name")
const kindOf = (s: WorkSample) => (s.paidOnKeppa ? "paid" : s.linkedJob ? "linked" : "shared");
export function WorkSamples({ samples, owner, linkable }: Props) {
  const editable = Boolean(linkable);
  const [editing, setEditing] = useState<WorkSample | "new" | null>(null);
  const move = useMoveSample();

  if (!editable && samples.length === 0) return null;

  return (
    <section className="mt-5 px-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-bold">Work samples</h2>
        {editable && (
          <span className="text-xs text-[#4F5F57]">
            {samples.length} of {MAX_SAMPLES}
          </span>
        )}
      </div>

      {samples.length > 0 && (
        <ol className="mt-2 grid grid-cols-2 gap-2">
          {samples.map((s, i) => {
            const kind = kindOf(s);
            const dark = kind !== "shared";
            return (
              <li key={s.id} className="flex flex-col">
                <a
                  href={s.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex min-h-[150px] flex-1 flex-col rounded-[14px] p-3 ${dark ? "bg-ink text-paper" : "bg-white"}`}
                >
                  <span className="text-[30px] font-extrabold leading-none font-stretch-[70%] tabular-nums">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={`mt-1 text-[11px] font-bold tracking-[0.1em] ${dark ? "text-lime" : "text-moss"}`}>
                    {s.skill.toUpperCase()}
                  </span>
                  <span className="mt-1.5 text-[13px] font-bold leading-snug">{s.title}</span>
                  {s.about && <span className={`text-[11px] ${dark ? "text-[#C9D6CF]" : "text-[#4F5F57]"}`}>{s.about}</span>}
                  <span className="mt-auto pt-2">
                    {kind === "paid" ? (
                      <span className="inline-block whitespace-nowrap rounded-full bg-lime px-2 py-0.5 text-[10px] font-bold text-ink">
                        ✓ Paid on Keppa
                      </span>
                    ) : kind === "linked" ? (
                      // No tick: nothing has checked a payment
                      <span className="inline-block whitespace-nowrap rounded-full border border-lime/60 px-2 py-0.5 text-[10px] font-bold text-lime">
                        {demo ? "Demo · finished Keppa job" : "Finished Keppa job"}
                      </span>
                    ) : (
                      <span className="block text-[10px] text-[#6F7C75]">Shared by @{owner}</span>
                    )}
                    {/* Where the link goes, before anyone taps it */}
                    <span className={`mt-1 flex items-center gap-1 text-[11px] underline ${dark ? "text-paper/80" : "text-ink"}`}>
                      {linkHost(s.link)} <ExternalLink size={11} aria-hidden />
                    </span>
                  </span>
                </a>
                {editable && (
                  <div className="mt-1 flex justify-end gap-1">
                    <IconButton label="Move up" disabled={i === 0 || move.isPending} onClick={() => move.mutate({ id: s.id, by: -1 })}>
                      <ArrowUp size={14} />
                    </IconButton>
                    <IconButton
                      label="Move down"
                      disabled={i === samples.length - 1 || move.isPending}
                      onClick={() => move.mutate({ id: s.id, by: 1 })}
                    >
                      <ArrowDown size={14} />
                    </IconButton>
                    <IconButton label={`Edit ${s.title}`} onClick={() => setEditing(s)}>
                      <Pencil size={14} />
                    </IconButton>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <p className="mt-2 text-xs text-[#4F5F57]">
        {demo
          ? `Demo samples, not real payments. On the live app, "Paid on Keppa" means Keppa checked the Pi payments for that job. Others are shared by ${editable ? "you" : `@${owner}`}.`
          : `"Paid on Keppa" means Keppa checked the Pi payments for that job. Others are shared by ${editable ? "you" : `@${owner}`} and aren't checked by Keppa.`}
      </p>

      {editable && samples.length < MAX_SAMPLES && (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="mt-3 flex h-12 w-full items-center justify-center gap-1.5 rounded-[14px] border-[1.5px] border-dashed border-ink text-sm font-semibold"
        >
          <Plus size={16} aria-hidden /> Add a sample
        </button>
      )}

      {editing && linkable && (
        <SampleSheet sample={editing === "new" ? null : editing} linkable={linkable} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

function IconButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-full bg-white disabled:opacity-40"
    >
      {children}
    </button>
  );
}

// Add or edit one sample
function SampleSheet({
  sample,
  linkable,
  onClose,
}: {
  sample: WorkSample | null;
  linkable: { id: string; title: string }[];
  onClose: () => void;
}) {
  const save = useSaveSample();
  const remove = useDeleteSample();
  const [title, setTitle] = useState(sample?.title ?? "");
  const [about, setAbout] = useState(sample?.about ?? "");
  const [skill, setSkill] = useState<Skill>(sample?.skill ?? "Design");
  const [link, setLink] = useState(sample?.link ?? "");
  const [contractId, setContractId] = useState(sample?.contractId ?? "");
  const [error, setError] = useState<string | null>(null);

  function submit() {
    if (!title.trim()) return setError("Give it a title.");
    if (!cleanLink(link)) return setError("Paste a full link that starts with https://");
    save.mutate(
      { id: sample?.id, title, about, skill, link, contractId: contractId || null },
      { onSuccess: onClose, onError: (e) => setError(e.message) },
    );
  }

  const field = "mt-1.5 h-11 w-full rounded-btn border border-line bg-white px-3 text-base outline-none focus:border-2 focus:border-ink";

  return (
    <Sheet open onClose={onClose} title={sample ? "Edit sample" : "Add a sample"}>
      <label className="block">
        <span className="text-sm text-[#4F5F57]">Title</span>
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={60} placeholder="Bakery brand kit" className={field} />
      </label>
      <label className="mt-3 block">
        <span className="text-sm text-[#4F5F57]">One line about it (optional)</span>
        <input
          value={about}
          onChange={(e) => setAbout(e.target.value)}
          maxLength={80}
          placeholder="Logo, colours and menu"
          className={field}
        />
      </label>
      <label className="mt-3 block">
        <span className="text-sm text-[#4F5F57]">Skill</span>
        <select value={skill} onChange={(e) => setSkill(e.target.value as Skill)} className={field}>
          {SKILLS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="mt-3 block">
        <span className="text-sm text-[#4F5F57]">Link to the work</span>
        <input
          type="url"
          inputMode="url"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://www.behance.net/…"
          className={field}
        />
      </label>
      {linkable.length > 0 && (
        <label className="mt-3 block">
          <span className="text-sm text-[#4F5F57]">Made on a Keppa job? (optional)</span>
          <select value={contractId} onChange={(e) => setContractId(e.target.value)} className={field}>
            <option value="">No, I made it elsewhere</option>
            {linkable.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-[#6F7C75]">Keppa checks the job's Pi payments before showing "Paid on Keppa".</span>
        </label>
      )}

      {error && (
        <p className="mt-2 text-sm text-fail" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        disabled={save.isPending}
        onClick={submit}
        className="mt-4 h-12 w-full rounded-full bg-ink font-semibold text-paper active:scale-[0.98] disabled:opacity-70"
      >
        {save.isPending ? "Saving…" : sample ? "Save changes" : "Add sample"}
      </button>
      {sample && (
        <button
          type="button"
          disabled={remove.isPending}
          onClick={() =>
            remove.mutate(sample.id, {
              onSuccess: () => {
                toast("Sample removed");
                onClose();
              },
              onError: (e) => setError(e.message),
            })
          }
          className="mt-2 h-11 w-full text-sm text-fail underline"
        >
          Remove this sample
        </button>
      )}
    </Sheet>
  );
}
