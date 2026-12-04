import { useEffect } from "react";
import { CloseIcon } from "./Icons";

const Modal = ({ open, title, children, onClose }) => {
    useEffect(() => {
        if (!open) return;
        const handleKey = (e) => {
            if (e.key === "Escape") onClose();
        };
        document.addEventListener("keydown", handleKey);
        return () => document.removeEventListener("keydown", handleKey);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onClick={onClose}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="modal-title"
                className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-cream p-6 text-ink shadow-sm dark:bg-slate-900 dark:text-slate-100"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mb-4 flex items-center justify-between gap-2">
                    <h3 id="modal-title" className="text-lg font-bold tracking-tight">{title}</h3>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Đóng"
                        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-ink/70 transition-colors hover:bg-black/5 hover:text-ink dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white"
                    >
                        <CloseIcon className="h-5 w-5" />
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
};

export default Modal;
