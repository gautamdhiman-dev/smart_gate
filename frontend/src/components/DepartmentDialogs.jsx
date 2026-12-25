import { useEffect, useState } from "react";
import { X, LoaderCircle } from "lucide-react";

const CODE_PATTERN = /^[A-Z0-9-]+$/;

const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold text-[#04204f] outline-none transition focus:border-[#f2b632] focus:ring-2 focus:ring-[#f2b632]/20 disabled:opacity-60";

/* ------------------------------ Modal shell ------------------------------ */

const ModalShell = ({ title, onClose, busy, children }) => {
    useEffect(() => {
        const handleKey = (event) => {
            if (event.key === "Escape" && !busy) onClose();
        };

        window.addEventListener("keydown", handleKey);

        return () => window.removeEventListener("keydown", handleKey);
    }, [onClose, busy]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !busy) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl sm:p-6"
            >
                <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="text-lg font-bold text-[#04204f]">
                        {title}
                    </h2>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={busy}
                        aria-label="Close"
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
                    >
                        <X size={18} />
                    </button>
                </div>

                {children}
            </div>
        </div>
    );
};

/* ----------------------------- Add department ---------------------------- */

// onSubmit({ code, courseName }) ek promise return kare;
// error throw karoge to message form me dikhega.
export const AddDepartmentModal = ({
    title = "Add Department",
    existingCodes = [],
    onSubmit,
    onClose,
}) => {
    const [code, setCode] = useState("");
    const [courseName, setCourseName] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    const handleSubmit = async (event) => {
        event.preventDefault();

        const normalizedCode = code.trim().toUpperCase();
        const name = courseName.trim();

        if (!normalizedCode || !name) {
            setFormError("Please fill in both fields.");
            return;
        }

        if (!CODE_PATTERN.test(normalizedCode)) {
            setFormError(
                "Code can contain only letters, numbers and hyphens."
            );
            return;
        }

        if (existingCodes.includes(normalizedCode)) {
            setFormError(`${normalizedCode} already exists.`);
            return;
        }

        try {
            setSubmitting(true);
            setFormError("");

            await onSubmit({ code: normalizedCode, courseName: name });

            onClose();
        } catch (err) {
            setFormError(err.message || "Something went wrong.");
            setSubmitting(false);
        }
    };

    return (
        <ModalShell title={title} onClose={onClose} busy={submitting}>
            <form onSubmit={handleSubmit} noValidate>

                <div className="mb-4">
                    <label
                        htmlFor="department-code"
                        className="mb-1.5 block text-sm font-bold text-[#04204f]"
                    >
                        Code
                    </label>

                    <input
                        id="department-code"
                        type="text"
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="e.g. BCA-AI"
                        disabled={submitting}
                        autoFocus
                        className={inputClass}
                    />
                </div>

                <div className="mb-4">
                    <label
                        htmlFor="department-course-name"
                        className="mb-1.5 block text-sm font-bold text-[#04204f]"
                    >
                        Course Name
                    </label>

                    <input
                        id="department-course-name"
                        type="text"
                        value={courseName}
                        onChange={(e) => setCourseName(e.target.value)}
                        placeholder="e.g. Bachelor of Computer Applications - AI"
                        disabled={submitting}
                        className={inputClass}
                    />
                </div>

                {formError && (
                    <p
                        role="alert"
                        className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600"
                    >
                        {formError}
                    </p>
                )}

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={submitting}
                        className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-[#04204f] transition hover:bg-slate-50 disabled:opacity-60"
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="flex items-center justify-center gap-2 rounded-lg bg-[#04204f] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#f2b632] hover:text-[#04204f] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {submitting && (
                            <LoaderCircle size={16} className="animate-spin" />
                        )}
                        Add
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};

/* ----------------------------- Confirm remove ---------------------------- */

export const ConfirmDialog = ({
    title,
    message,
    confirmLabel = "Remove",
    loading = false,
    onConfirm,
    onCancel,
}) => (
    <ModalShell title={title} onClose={onCancel} busy={loading}>
        <p className="mb-5 text-sm text-slate-600">{message}</p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
                type="button"
                onClick={onCancel}
                disabled={loading}
                className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-[#04204f] transition hover:bg-slate-50 disabled:opacity-60"
            >
                Cancel
            </button>

            <button
                type="button"
                onClick={onConfirm}
                disabled={loading}
                className="flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
                {loading && (
                    <LoaderCircle size={16} className="animate-spin" />
                )}
                {confirmLabel}
            </button>
        </div>
    </ModalShell>
);