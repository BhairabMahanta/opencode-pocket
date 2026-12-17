import { useEffect, type ReactNode } from "react";
import { Icon } from "./Icon";

export function Sheet({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="sheet-overlay" onClick={onClose} role="presentation">
      <div className="sheet" onClick={(event) => event.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sheet-handle" />
        {title && (
          <div className="sheet-head">
            <div className="sheet-title">{title}</div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <Icon name="close" size={20} />
            </button>
          </div>
        )}
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function SheetAction({
  icon,
  label,
  hint,
  danger,
  onClick,
}: {
  icon: React.ComponentProps<typeof Icon>["name"];
  label: string;
  hint?: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" className={`sheet-action${danger ? " danger" : ""}`} onClick={onClick}>
      <span className="sheet-action-icon">
        <Icon name={icon} size={20} />
      </span>
      <span className="sheet-action-text">
        <span className="sheet-action-label">{label}</span>
        {hint && <span className="sheet-action-hint">{hint}</span>}
      </span>
      <Icon name="chevronRight" size={17} className="sheet-action-chevron" />
    </button>
  );
}
