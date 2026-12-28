import { useState } from "react";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { MAX_STAGES } from "../../lib/rules";
import { fieldClass, shortDate, today, type MilestoneDraft } from "../../lib/milestones";

type Props = {
  milestones: MilestoneDraft[];
  onChange: (next: MilestoneDraft[]) => void;
  startEditing?: number | null;
};

// A short list of milestones. Each one is a single line until you tap it to change it.
export function MilestoneEditor({ milestones, onChange, startEditing = null }: Props) {
  const [editing, setEditing] = useState<number | null>(startEditing);

  function change(i: number, field: keyof MilestoneDraft, value: string) {
    onChange(milestones.map((m, j) => (j === i ? { ...m, [field]: value } : m)));
  }

  function add() {
    onChange([...milestones, { title: "", amount: "", date: "", deliverables: "" }]);
    setEditing(milestones.length);
  }

  function remove(i: number) {
    onChange(milestones.filter((_, j) => j !== i));
    setEditing(null);
  }

  return (
    <div>
      <div className="overflow-hidden rounded-[14px] bg-white">
        {milestones.map((m, i) =>
          editing === i ? (
            <div key={i} className="space-y-2 border-b border-[#EEEAE0] p-3 last:border-0">
              <input
                value={m.title}
                onChange={(e) => change(i, "title", e.target.value)}
                placeholder={`Milestone ${i + 1}, e.g. Logo`}
                aria-label={`Milestone ${i + 1} name`}
                autoFocus
                className={`${fieldClass} bg-[#F6F4EE]`}
              />
              <input
                value={m.deliverables}
                onChange={(e) => change(i, "deliverables", e.target.value)}
                placeholder="What they'll get, e.g. logo in PNG and SVG"
                aria-label={`Milestone ${i + 1} deliverables`}
                maxLength={200}
                className={`${fieldClass} bg-[#F6F4EE]`}
              />
              <div className="grid grid-cols-2 gap-2">
                <div className={`${fieldClass} flex items-center gap-2 bg-[#F6F4EE]`}>
                  <input
                    value={m.amount}
                    onChange={(e) => change(i, "amount", e.target.value)}
                    inputMode="decimal"
                    placeholder="300"
                    aria-label={`Milestone ${i + 1} price`}
                    className="w-full bg-transparent outline-none"
                  />
                  <span className="text-[#6F7C75]">Pi</span>
                </div>
                <input
                  type="date"
                  value={m.date}
                  min={today()}
                  onChange={(e) => change(i, "date", e.target.value)}
                  aria-label={`Milestone ${i + 1} due date`}
                  className={`${fieldClass} bg-[#F6F4EE]`}
                />
              </div>
              <div className="flex justify-between">
                {milestones.length > 1 ? (
                  <button type="button" onClick={() => remove(i)} className="flex items-center gap-1 text-xs text-fail">
                    <Trash2 size={14} aria-hidden /> Remove
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" onClick={() => setEditing(null)} className="text-xs font-semibold">
                  Done
                </button>
              </div>
            </div>
          ) : (
            <button
              key={i}
              type="button"
              onClick={() => setEditing(i)}
              className="block w-full border-b border-[#EEEAE0] px-3 py-2.5 text-left text-[13px] last:border-0"
            >
              <span className="flex items-center justify-between gap-3">
                <span className="truncate">
                  {i + 1} · {m.title.trim() || "Untitled"}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <b>{m.amount ? `${m.amount} Pi` : "No price"}</b>
                  <span className="text-[#6F7C75]">· {shortDate(m.date)}</span>
                  <ChevronDown size={14} className="text-[#6F7C75]" aria-hidden />
                </span>
              </span>
              <span className={`mt-0.5 block truncate text-xs ${m.deliverables.trim() ? "text-[#6F7C75]" : "text-fail"}`}>
                {m.deliverables.trim() ? `You'll get: ${m.deliverables.trim()}` : "Add what the client gets"}
              </span>
            </button>
          ),
        )}
      </div>
      {milestones.length < MAX_STAGES && (
        <button type="button" onClick={add} className="mt-2 flex items-center gap-1 text-[13px] font-semibold">
          <Plus size={15} aria-hidden /> Add a milestone
        </button>
      )}
    </div>
  );
}
