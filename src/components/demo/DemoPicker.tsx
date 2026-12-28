import { Sheet } from "../ui/Sheet";
import { createNewDemoUser, resetDemo, setCurrentUser } from "../../api/mock/db";

type Props = { open: boolean; onClose: () => void; onPicked: () => void };

// Mock mode only: stands in for Pi's own sign-in, so each tab can be a different person.
// This picks a different demo account. It is not a way to switch roles on one account.
const ACCOUNTS = [
  { username: "tunde", label: "@tunde", hint: "Freelancer · has an offer waiting from Ada" },
  { username: "ada", label: "@ada", hint: "Client · proposals to review, an offer sent to Tunde" },
];

export function DemoPicker({ open, onClose, onPicked }: Props) {
  function pick(username: string) {
    setCurrentUser(username);
    onPicked();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Sign in to the demo">
      <p className="-mt-1 text-sm text-[#3F5148]">
        This is demo mode, so no real Pi is used. Pick an account. Open a second tab to be the other person.
      </p>
      <div className="mt-4 space-y-2">
        {ACCOUNTS.map((a) => (
          <button
            key={a.username}
            type="button"
            onClick={() => pick(a.username)}
            className="flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left active:scale-[0.99]"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink font-bold text-lime">
              {a.username.charAt(0).toUpperCase()}
            </span>
            <span>
              <span className="block font-semibold">{a.label}</span>
              <span className="block text-xs text-[#6F7C75]">{a.hint}</span>
            </span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => pick(createNewDemoUser())}
          className="w-full rounded-2xl border-[1.5px] border-dashed border-[#B9B2A2] p-3.5 text-left text-sm font-semibold"
        >
          Start as a new account
          <span className="block text-xs font-normal text-[#6F7C75]">Goes through first sign-in and picks an account type</span>
        </button>
      </div>
      <button
        type="button"
        onClick={() => {
          resetDemo();
          window.location.reload();
        }}
        className="mt-4 h-10 w-full text-xs text-[#6F7C75] underline"
      >
        Reset the demo to the start
      </button>
    </Sheet>
  );
}
