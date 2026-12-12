
import { ArrowLeft, Upload, CheckCircle, AlertCircle } from "lucide-react";

export const MembersValidation = ({
    validStudents = [],
    invalidStudents = [],
    memberType,
    onUploadAgain,
    onConfirmInsert,
    loading
}) => {

    const hasInvalidStudents = invalidStudents.length > 0;

    const data = hasInvalidStudents
        ? invalidStudents
        : validStudents;

    const columns = data.length > 0
        ? Object.keys(data[0])
        : [];

    return (
        <div className="h-[calc(100dvh-120px)] overflow-hidden p-3 sm:p-4 lg:p-5">

            <section className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">

                {/* Header */}
                <div className="mb-5 flex shrink-0 items-center gap-3">

                    <button
                        onClick={onUploadAgain}
                        disabled={loading}
                        className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-[#04204f] transition hover:bg-slate-200"
                    >
                        <ArrowLeft size={22} />
                    </button>

                    <div>
                        <h1 className="text-xl font-bold text-[#04204f]">
                            {hasInvalidStudents
                                ? `${memberType} Validation`
                                : `${memberType} Validation Successful`
                            }
                        </h1>

                        <p className="text-sm text-slate-500">
                            Total {memberType}: {validStudents.length + invalidStudents.length}
                        </p>
                    </div>

                </div>

                {/* Validation Message */}
                <div className={`mb-5 flex shrink-0 items-center gap-3 rounded-lg border p-4 ${
                    hasInvalidStudents
                        ? "border-red-200 bg-red-50"
                        : "border-green-200 bg-green-50"
                }`}>

                    {hasInvalidStudents ? (
                        <AlertCircle className="shrink-0 text-red-600" size={24} />
                    ) : (
                        <CheckCircle className="shrink-0 text-green-600" size={24} />
                    )}

                    <div>
                        <h2 className={`font-semibold ${
                            hasInvalidStudents ? "text-red-700" : "text-green-700"
                        }`}>
                            {hasInvalidStudents
                                ? `${invalidStudents.length} Invalid Records Found`
                                : "All Data Is Valid!"
                            }
                        </h2>

                        <p className="text-sm text-slate-600">
                            {hasInvalidStudents
                                ? "Please review the invalid records and upload the file again."
                                : "All records are valid. Click below to insert students."
                            }
                        </p>
                    </div>

                </div>

                {/* Table */}
                <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-slate-200">

                    {data.length > 0 ? (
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
                    ) : (
                        <div className="flex h-full items-center justify-center text-slate-500">
                            No records available.
                        </div>
                    )}

                </div>

                {/* Buttons */}
                <div className="mt-4 flex shrink-0 justify-end gap-3">

                    {hasInvalidStudents ? (
                        <button
                            onClick={onUploadAgain}
                            disabled={loading}
                            className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-[#04204f] transition-all duration-200 hover:bg-slate-100 hover:border-slate-400 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Upload Again
                        </button>
                    ) : (
                        <button
                            onClick={onConfirmInsert}
                            disabled={loading || validStudents.length === 0}
                            className="flex items-center gap-2 rounded-lg bg-[#04204f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0b316c] disabled:cursor-not-allowed disabled:opacity-60 sm:px-8"
                        >
                            <Upload size={18} />
                            {loading ? "Inserting..." : "Confirm & Insert"}
                        </button>
                    )}

                </div>

            </section>

        </div>
    );
};
