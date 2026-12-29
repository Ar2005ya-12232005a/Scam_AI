import { useEffect, useRef, type ReactNode } from "react";

/** A panel that slides up from the bottom. Tapping outside, or Back/Esc, closes it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const ready = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    // It opens under the finger, so the second half of a double tap must not choose anything.
    const timer = window.setTimeout(() => { ready.current = true; }, 450);
    return () => {
      ready.current = false;
      clearTimeout(timer);
      element?.close();
    };
  }, []);

  return (
    <dialog ref={dialog} className="wa-sheet" aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClickCapture={(event) => { if (!ready.current) event.stopPropagation(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div>
        <h2 tabIndex={-1} autoFocus>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
