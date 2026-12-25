import { GraduationCap, ArrowRight, LoaderCircle, Trash2 } from "lucide-react";

export const DepartmentCard = ({
    code,
    courseName,
    loading = false,
    deleting = false,
    onClick,
    onDelete,
}) => {
    const busy = loading || deleting;

    return (
        <div className="relative">

            <button
                type="button"
                disabled={busy}
                onClick={onClick}
                className="group flex min-h-[125px] w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left shadow-sm transition-colors duration-200 hover:border-[#f2b632] disabled:cursor-wait disabled:opacity-70 sm:px-6"
            >

                {/* Graduation Icon */}
                <div className="flex shrink-0 items-center justify-center">
                    <GraduationCap
                        size={62}
                        strokeWidth={1.8}
                        className="text-[#04204f]"
                        fill="#04204f"
                    />
                </div>

                {/* Vertical Divider */}
                <div className="h-14 w-px shrink-0 bg-slate-300" />

                {/* Details */}
                <div className="min-w-0 flex-1">

                    <h2 className="mb-1 text-lg font-bold text-[#04204f] sm:text-xl">
                        {code}
                    </h2>

                    <p className="text-xs font-semibold leading-5 text-slate-500 sm:text-sm">
                        {courseName}
                    </p>

                    {loading && (
                        <p className="mt-1 text-xs font-medium text-[#04204f]">
                            Loading students...
                        </p>
                    )}
                </div>

                {/* Arrow / Loader */}
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#04204f] text-white transition-colors duration-200 group-hover:bg-[#f2b632] group-hover:text-[#04204f]">
                    {loading ? (
                        <LoaderCircle size={21} className="animate-spin" />
                    ) : (
                        <ArrowRight size={21} strokeWidth={2.5} />
                    )}
                </div>
            </button>

            {/* Remove button (sirf tab dikhta hai jab onDelete diya ho) */}
            {onDelete && (
                <button
                    type="button"
                    onClick={onDelete}
                    disabled={busy}
                    aria-label={`Remove ${code}`}
                    title={`Remove ${code}`}
                    className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                >
                    {deleting ? (
                        <LoaderCircle size={17} className="animate-spin" />
                    ) : (
                        <Trash2 size={17} />
                    )}
                </button>
            )}
        </div>
    );
};