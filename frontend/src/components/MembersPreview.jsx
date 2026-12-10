
import { ArrowLeft, Upload } from "lucide-react";

export const MembersPreview = ({
    data,
    memberType,
    onBack,
    onConfirm,
    loading
}) => {

    if (!data || data.length === 0) return null;

    const columns = Object.keys(data[0]);

    return (
        <div className="h-[calc(100dvh-120px)] overflow-hidden p-3 sm:p-4 lg:p-5">

            <section className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

                {/* Header */}
                <div className="mb-5 flex shrink-0 items-center gap-3">

                    <button
                        onClick={onBack}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-[#04204f]"
                    >
                        <ArrowLeft size={22} />
                    </button>

                    <div>
                        <h1 className="text-xl font-bold text-[#04204f]">
                            Preview {memberType} Data
                        </h1>

                        <p className="text-sm text-slate-500">
                            Total {memberType}: {data.length}
                        </p>
                    </div>

                </div>

                {/* Table */}
                <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200">

                    <table className="w-full min-w-max border-collapse text-left">

                        <thead className="sticky top-0 bg-[#04204f] text-white">
                            <tr>
                                <th className="p-3">#</th>

                                {columns.map((column) => (
                                    <th key={column} className="p-3">
                                        {column}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody>
                            {data.map((member, index) => (
                                <tr
                                    key={index}
                                    className="border-b border-slate-200 hover:bg-slate-50"
                                >
                                    <td className="p-3">{index + 1}</td>

                                    {columns.map((column) => (
                                        <td key={column} className="p-3">
                                            {member[column] ?? "-"}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>

                    </table>

                </div>

                {/* Buttons */}
                <div className="mt-4 flex shrink-0 justify-end gap-3">

                    <button
                        onClick={onBack}
                        disabled={loading}
                        className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-[#04204f] transition-all duration-200 hover:bg-slate-100 hover:border-slate-400 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Back
                    </button>

                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className="flex items-center gap-2 rounded-lg bg-[#04204f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0b316c] disabled:cursor-not-allowed disabled:opacity-60 sm:px-8"
                    >
                        <Upload size={18} />
                        {loading ? "Uploading..." : "Confirm & Upload"}
                    </button>

                </div>

            </section>

        </div>
    );
};
