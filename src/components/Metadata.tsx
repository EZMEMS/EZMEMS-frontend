import { useEffect, useRef, type ReactNode } from "react";
import "./Metadata.css";

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className="metadata modal"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <header>
        {title}
        <button type="button" aria-label="Close" onClick={close}>
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
export function Feedback({
  state,
}: {
  state: { error: string; busy: boolean; refresh: () => void };
}) {
  return (
    <>
      {state.busy && <p role="status">Loading…</p>}
      {state.error && (
        <p role="alert">
          {state.error}{" "}
          <button disabled={state.busy} onClick={state.refresh}>
            Refresh
          </button>
        </p>
      )}
    </>
  );
}
export const colors: Record<string, string> = {
  violet: "#8A2BE2",
  green: "#207C26",
  blue: "#3753A3",
  red: "#E2312B",
  yellow: "#E2D02B",
};
export function Palette({
  value,
  change,
  options = colors,
}: {
  value: string;
  change: (color: string) => void;
  options?: Record<string, string>;
}) {
  return (
    <div className="palette">
      {Object.entries(options).map(([name, color]) => (
        <button
          type="button"
          key={name}
          style={{ background: color }}
          aria-label={name}
          title={name}
          aria-pressed={name.toLowerCase() === value.toLowerCase()}
          onClick={() => change(name)}
        />
      ))}
    </div>
  );
}
