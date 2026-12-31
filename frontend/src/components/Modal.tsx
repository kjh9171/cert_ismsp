import { useEffect, type ReactNode } from "react";
import { X, AlertTriangle, Loader2 } from "lucide-react";

type ModalSize = "sm" | "md" | "lg" | "xl";

const WIDTH: Record<ModalSize, string> = {
  sm: "max-w-md",
  md: "max-w-xl",
  lg: "max-w-3xl",
  xl: "max-w-5xl",
};

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: ModalSize;
}

export function Modal({ open, onClose, title, children, footer, size = "md" }: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center overflow-y-auto bg-navy-950/55 p-3 backdrop-blur-[3px] animate-fade-in sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`card my-4 w-full ${WIDTH[size]} overflow-hidden rounded-2xl shadow-pop animate-fade-up`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-slate-200/80 bg-gradient-to-r from-white to-slate-50/70 px-6 py-4">
          <h3 className="flex min-w-0 items-center gap-2 text-[15.5px] font-black tracking-[-0.015em] text-navy-900">
            {title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="icon-btn -mr-1.5"
            aria-label="닫기"
          >
            <X size={18} />
          </button>
        </div>
        <div className="max-h-[72vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/80 bg-slate-50/80 px-6 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmText?: string;
  cancelText?: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmText = "삭제",
  cancelText = "취소",
  loading = false,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={
        <span className="flex items-center gap-2.5 text-red-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 ring-1 ring-inset ring-red-600/15">
            <AlertTriangle size={17} />
          </span>
          {title}
        </span>
      }
      size="sm"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={loading}>
            {cancelText}
          </button>
          <button type="button" className="btn-danger" onClick={onConfirm} disabled={loading}>
            {loading && <Loader2 size={15} className="animate-spin" />}
            {confirmText}
          </button>
        </>
      }
    >
      <div className="pl-[42px] text-[13px] font-medium leading-relaxed text-slate-600">{message}</div>
    </Modal>
  );
}
