import { AlertTriangle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = true,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[rgba(246,238,230,0.18)] bg-[#231916] p-6 text-[#f6eee6] shadow-2xl">
        <div className="flex items-start gap-3">
          {destructive && (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#b84824]/20 text-[#f08b7d]">
              <AlertTriangle className="h-5 w-5" />
            </div>
          )}
          <div>
            <h3
              id="confirm-modal-title"
              className="text-2xl font-medium leading-tight"
              style={{ fontFamily: 'var(--serif)' }}
            >
              {title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-[#c2b3a6]">{description}</p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="cursor-pointer rounded-full border border-[rgba(246,238,230,0.28)] px-4 py-2 text-xs uppercase tracking-[0.12em] text-[#f6eee6] transition hover:bg-[#f6eee6]/10 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`cursor-pointer rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition disabled:opacity-50 ${
              destructive
                ? 'bg-[#b84824] text-[#fff1e2] hover:bg-[#c8512b]'
                : 'bg-[#d4844a] text-[#120d0c] hover:bg-[#e1965d]'
            }`}
          >
            {busy ? 'Working…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
