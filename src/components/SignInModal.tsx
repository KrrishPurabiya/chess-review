import { useEffect, useRef } from "react";
import { BookmarkIcon, CheckCircleIcon, CloseIcon } from "./Icons";

interface SignInModalProps {
  open: boolean;
  onClose: () => void;
  savedPuzzleCount: number;
}

/**
 * Accessible, non-blocking preview modal shown only when clicking Save / Sign in.
 * Review itself stays completely open with no sign-up wall.
 */
export function SignInModal({
  open,
  onClose,
  savedPuzzleCount,
}: SignInModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-modal-title"
        className="animate-rise w-full max-w-md rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--felt-soft)] border border-[var(--felt)]/40 text-[var(--felt-bright)] flex items-center justify-center shrink-0">
              <BookmarkIcon size={18} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--accent)] font-semibold">
                Slice 5 · AWS Amplify
              </p>
              <h2
                id="signin-modal-title"
                className="font-display text-2xl text-[var(--text)] mt-0.5 leading-tight"
              >
                Save your games &amp; stats
              </h2>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="focus-ring min-w-10 min-h-10 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-raised)] flex items-center justify-center transition-colors"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <p className="text-sm text-[var(--text-muted)] leading-relaxed">
          Your first review never requires an account. When AWS Amplify Auth and
          database storage are wired up, signing in will unlock:
        </p>

        <ul className="space-y-2.5 text-sm text-[var(--text)]">
          {[
            "Cloud-saved reviews and your single weekly blunder focus",
            "Arsenal ranking openings and tactics split by White and Black",
            "Shared game reviews, friend challenges, and head-to-head rivalries",
            "Plain-English AI coach explanations via backend function",
          ].map((item) => (
            <li key={item} className="flex items-start gap-2.5">
              <CheckCircleIcon
                size={16}
                className="text-[var(--felt-bright)] shrink-0 mt-0.5"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] px-3.5 py-3 text-xs text-[var(--text-muted)] leading-relaxed">
          Currently stored in this browser:{" "}
          <span className="text-[var(--text)] font-semibold font-mono-num">
            {savedPuzzleCount}
          </span>{" "}
          Blunder Buster puzzle{savedPuzzleCount === 1 ? "" : "s"} and your
          practice streak.
        </div>

        <button
          type="button"
          onClick={onClose}
          className="focus-ring w-full min-h-11 rounded-xl bg-[var(--accent)] hover:bg-[var(--accent-strong)] text-[var(--on-accent)] font-semibold py-2.5 text-sm transition-colors"
        >
          Back to review
        </button>
      </div>
    </div>
  );
}
