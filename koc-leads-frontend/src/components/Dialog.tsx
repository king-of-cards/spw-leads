import { useEffect, useRef, type ReactNode } from "react";
import { Icon } from "./Icon";

interface Props {
  title: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/** A box on top of the page. It closes with the X button or the Esc key. */
export function Dialog({ title, wide = false, onClose, children }: Props) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = box.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={box}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        if (!box.current?.open) onClose(); // the browser closed it by itself
      }}
      className={`m-auto max-h-[calc(100dvh-24px)] rounded-[18px] bg-white text-ink backdrop:bg-[#1e1630]/50 ${
        wide
          ? "w-[min(1080px,calc(100vw-24px))]"
          : "w-[min(440px,calc(100vw-24px))]"
      }`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-white px-5 pt-4 pb-3">
        <h2 className="min-w-0 truncate text-xl font-semibold">{title}</h2>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-brand-tint"
        >
          <Icon name="close" />
        </button>
      </div>
      <div className="px-5 pb-5">{children}</div>
    </dialog>
  );
}
