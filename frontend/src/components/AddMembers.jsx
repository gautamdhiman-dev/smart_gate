
import { ToastContainer, toast } from 'react-toastify';
import { useRef, useState } from "react";
import axios from "axios";
import * as XLSX from "xlsx";
import { MembersPreview } from './MembersPreview';
import { MembersValidation } from './MembersValidation';

import {
    ArrowLeft,
    FileSpreadsheet,
    Upload,
    Info,
} from "lucide-react";

export const AddMembers = ({
    memberType = "students",
    onBack,
    onUpload,
}) => {
    const fileInputRef = useRef(null);

    const [selectedFile, setSelectedFile] = useState(null);
    const [isDragging, setIsDragging] = useState(false);
    const [loading, setLoading] = useState(false);
    const [excelData, setExcelData] = useState([]);
    const [showPreview, setShowPreview] = useState(false);
    const [showValidation, setShowValidation] = useState(false);
    const [validStudents, setValidStudents] = useState([]);
    const [invalidStudents, setInvalidStudents] = useState([]);

    // Read Excel File
    const handleFile = async (file) => {
        if (!file) return;

        const validExtensions = [".xlsx", ".xls"];

        const isValid = validExtensions.some((ext) =>
            file.name.toLowerCase().endsWith(ext)
        );

        if (!isValid) {
            toast.error("Please select a valid Excel file");
            return;
        }

        try {
            const buffer = await file.arrayBuffer();

            const workbook = XLSX.read(buffer, {
                type: "array"
            });

            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];

            const data = XLSX.utils.sheet_to_json(worksheet);

            if (data.length === 0) {
                toast.error("Excel file is empty!");
                return;
            }

            setExcelData(data);
            setSelectedFile(file);
            setShowPreview(true);

        } catch (error) {
            toast.error("Unable to read Excel file!");
        }
    };

    // Handle Drag and Drop
    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFile(e.dataTransfer.files[0]);
    };

    // Confirm and Send Data to Backend
    const handleConfirm = async () => {
        if (!selectedFile || loading) return;

        try {
            setLoading(true);

            const formData = new FormData();

            formData.append("file", selectedFile);
            formData.append("memberType", memberType);

            const response = await axios.post(
                'http://localhost:3000/api/students/bulk-upload',
                formData,
                {
                    withCredentials: true
                }
            );

            const valid = response.data.validStudents || [];
            const invalid = response.data.invalidStudents || [];

            setValidStudents(valid);
            setInvalidStudents(invalid);

            // Open validation screen in both cases
            setShowValidation(true);

        } catch (error) {
            toast.error(
                error.response?.data?.message || "File upload failed!"
            );
        } finally {
            setLoading(false);
        }
    };

    const handleUploadAgain = () => {
        setShowValidation(false);
        setShowPreview(false);

        setValidStudents([]);
        setInvalidStudents([]);
        setExcelData([]);
        setSelectedFile(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    };

    const handleConfirmInsert = async () => {
        if (validStudents.length === 0 || loading) return;

        try {
            setLoading(true);

            const response = await axios.post(
                'http://localhost:3000/api/students/bulk-insert',
                {
                    students: validStudents
                },
                {
                    withCredentials: true
                }
            );

            toast.success(
                response.data.message || "Students inserted successfully!"
            );

            // Clear data after successful insertion
            setExcelData([]);
            setSelectedFile(null);
            setValidStudents([]);
            setInvalidStudents([]);
            setShowValidation(false);
            setShowPreview(false);

            if (fileInputRef.current) {
                fileInputRef.current.value = "";
            }

            if (onUpload) {
                onUpload(response.data);
            }

        } catch (error) {
            toast.error(
                error.response?.data?.message || "Students insertion failed!"
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <ToastContainer
                position="top-center"
                style={{
                    top: "30%",
                    left: "60%",
                }}
            />
            {

            showValidation ? (
                <MembersValidation
                    validStudents={validStudents}
                    invalidStudents={invalidStudents}
                    memberType={memberType}
                    onUploadAgain={handleUploadAgain}
                    onConfirmInsert={handleConfirmInsert}
                    loading={loading}
                />
            ) : showPreview ? (
                    <MembersPreview
                        data={excelData}
                        memberType={memberType}
                        onBack={() => setShowPreview(false)}
                        onConfirm={handleConfirm}
                        loading={loading}
                    />
                ) : (

                    <div className="h-[calc(100dvh-120px)] min-h-0 overflow-hidden p-3 sm:p-4 lg:p-5">

                        <section className="flex h-full min-h-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 lg:p-6">

                            {/* Header */}
                            <div className="mb-4 flex shrink-0 items-center gap-3 sm:gap-5">

                                <button
                                    onClick={onBack}
                                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#04204f] transition hover:bg-slate-200 sm:h-12 sm:w-12"
                                    aria-label="Back"
                                >
                                    <ArrowLeft size={22} />
                                </button>

                                <div className="min-w-0">
                                    <h1 className="text-xl font-bold text-[#04204f] sm:text-2xl">
                                        Add {memberType}
                                    </h1>

                                    <p className="mt-1 text-xs text-[#04204f] sm:text-sm">
                                        Upload an Excel file containing {memberType.toLowerCase()} data to add multiple {memberType.toLowerCase()} at once.
                                    </p>
                                </div>

                            </div>

                            {/* Upload Area */}
                            <div
                                onClick={() => {
                                    if (!loading) fileInputRef.current?.click();
                                }}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    if (!loading) setIsDragging(true);
                                }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={handleDrop}
                                className={`flex min-h-0 flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed px-3 py-4 text-center transition
                            ${isDragging
                                        ? "border-[#f2b632] bg-amber-50"
                                        : "border-slate-300 hover:border-[#f2b632]"
                                    }
                            ${loading ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                            >

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".xlsx,.xls"
                                    className="hidden"
                                    disabled={loading}
                                    onChange={(e) => handleFile(e.target.files[0])}
                                />

                                <div className="relative mb-3">
                                    <FileSpreadsheet
                                        size={72}
                                        strokeWidth={1.5}
                                        className="text-slate-400 sm:h-20 sm:w-20"
                                    />

                                    <span className="absolute -bottom-1 -right-2 flex h-9 w-9 items-center justify-center rounded-full bg-[#04204f] text-white">
                                        <Upload size={19} />
                                    </span>
                                </div>

                                <h2 className="max-w-full break-all text-lg font-bold text-[#04204f] sm:text-xl">
                                    {selectedFile ? selectedFile.name : "Upload Excel File"}
                                </h2>

                                <p className="mt-2 text-sm text-[#04204f] sm:text-base">
                                    {selectedFile
                                        ? "File selected successfully"
                                        : "Drag and drop your file here, or click to browse"}
                                </p>

                                <p className="mt-2 text-xs text-slate-400 sm:text-sm">
                                    Supported format: .xlsx, .xls
                                </p>

                            </div>

                            {/* Upload Button */}
                            <div className="flex gap-3 shrink-0 justify-center py-3">

                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={loading}
                                    className="flex items-center gap-2 rounded-lg bg-[#04204f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0b316c] disabled:cursor-not-allowed disabled:opacity-60 sm:px-8"
                                >
                                    <Upload size={19} />
                                    Select Excel File
                                </button>

                                {
                                    selectedFile && excelData.length > 0 && (
                                        <button
                                            onClick={() => setShowPreview(true)}
                                            className="flex items-center gap-2 rounded-lg bg-[#04204f] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0b316c] disabled:cursor-not-allowed disabled:opacity-60 sm:px-8"
                                        >
                                            View Preview
                                        </button>
                                    )
                                }

                            </div>

                            {/* Information Strip */}
                            <div className="flex shrink-0 items-center gap-3 rounded-lg bg-[#e9efff] px-3 py-3 text-[#04204f] sm:px-5">

                                <Info
                                    size={22}
                                    fill="currentColor"
                                    stroke="white"
                                    className="shrink-0"
                                />

                                <p className="text-xs font-medium sm:text-sm">
                                    Make sure your Excel file contains the required data in the correct format.
                                </p>

                            </div>

                        </section>

                    </div>
                )
            }
        </>
    );
};
