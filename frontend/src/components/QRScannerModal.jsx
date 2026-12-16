import { useEffect, useRef, useState, useCallback } from "react";
import { Html5Qrcode } from "html5-qrcode";
import {
  ScanLine,
  Camera,
  CheckCircle2,
  XCircle,
  UserRound,
  Clock,
  X,
  Loader2,
} from "lucide-react";

const READER_ID = "maimt-qr-reader";
const SCAN_API_URL = "http://localhost:3000/api/attendance/scan";

const scanAttendance = async (uid) => {
  const res = await fetch(SCAN_API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ barcode_id: uid }),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    console.error("Scan API returned non-JSON response:", err);
  }

  if (!res.ok || !data?.success) {
    throw new Error(data?.message || "Could not mark attendance");
  }
  return data;
};

const STATUS_STYLES = {
  PRESENT: "bg-green-100 text-green-700",
  LATE: "bg-amber-100 text-amber-700",
  ABSENT: "bg-red-100 text-red-700",
};

const formatDate = (value) => {
  if (!value) return "—";
  const d = new Date(`${value}T00:00:00`);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "—";
  const [h, m] = value.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;
  const suffix = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
};

export const QRScannerModal = ({ open, onClose, onExit }) => {
  // scanning | loading | success | error
  const [phase, setPhase] = useState("scanning");
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [attempt, setAttempt] = useState(0); // camera restart ke liye
  const handledRef = useRef(false);

  const resetScan = useCallback(() => {
    handledRef.current = false;
    setResult(null);
    setErrorMsg("");
    setCameraError("");
    setCameraOn(false);
    setPhase("scanning");
    setAttempt((n) => n + 1);
  }, []);

  // Modal open hone par fresh state
  useEffect(() => {
    if (open) resetScan();
  }, [open, resetScan]);

  // Escape se band karna
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Camera start / stop
  useEffect(() => {
    if (!open || phase !== "scanning") return;

    const scanner = new Html5Qrcode(READER_ID);
    let started = false;
    let cancelled = false;

    const handleSuccess = async (decodedText) => {
      if (handledRef.current) return; // duplicate reads ignore
      handledRef.current = true;
      setPhase("loading");
      try {
        const data = await scanAttendance(decodedText.trim());
        console.log("Attendance data:", data.attendance);
        setResult(data);
        setPhase("success");
      } catch (err) {
        setErrorMsg(err?.message || "Could not mark attendance");
        setPhase("error");
      }
    };

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 220, height: 220 } },
        handleSuccess,
        () => {} // har frame ke "QR not found" errors ignore
      )
      .then(() => {
        started = true;
        if (cancelled) {
          scanner.stop().catch(() => {});
        } else {
          setCameraOn(true);
        }
      })
      .catch(() => {
        if (!cancelled)
          setCameraError(
            "Camera could not be opened. Allow camera access and try again."
          );
      });

    return () => {
      cancelled = true;
      setCameraOn(false);
      if (started) {
        scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => {});
      }
    };
  }, [open, phase, attempt]);

  if (!open) return null;

  const attendance = result?.attendance;
  const statusKey = String(attendance?.status || "").toUpperCase();
  const isLate = statusKey === "LATE";

  const handleExit = () => {
    onClose?.();
    onExit?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#04204f]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-scanner-title"
    >
      <div className="relative w-full max-w-4xl rounded-2xl bg-white p-5 shadow-xl sm:p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close scanner"
          className="absolute right-3 top-3 rounded-full p-1.5 text-[#04204f]/60 hover:bg-slate-100 hover:text-[#04204f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f0b429]"
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div className="flex items-center gap-4 border-b-2 border-[#f0b429] pb-4 pr-8">
          <ScanLine size={44} className="shrink-0 text-[#04204f]" />
          <div>
            <h2
              id="qr-scanner-title"
              className="text-2xl font-bold text-[#04204f]"
            >
              QR Code Scanner
            </h2>
            <p className="text-sm text-[#04204f]/70">
              Scan student QR code to mark attendance
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-[1.1fr_1fr]">
          {/* Camera side */}
          <div className="flex flex-col gap-3">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#04204f]">
              <div
                id={READER_ID}
                className="h-full w-full [&_video]:h-full [&_video]:w-full [&_video]:object-cover"
              />

              {cameraOn && (
                <span className="absolute left-3 top-3 flex items-center gap-2 rounded-md bg-white/90 px-2.5 py-1 text-xs font-medium text-[#04204f]">
                  <span className="h-2 w-2 rounded-full bg-green-500" />
                  Camera Active
                </span>
              )}

              {phase === "scanning" && cameraOn && (
                <>
                  <div className="pointer-events-none absolute inset-[18%]">
                    <span className="absolute left-0 top-0 h-8 w-8 rounded-tl-lg border-l-4 border-t-4 border-white" />
                    <span className="absolute right-0 top-0 h-8 w-8 rounded-tr-lg border-r-4 border-t-4 border-white" />
                    <span className="absolute bottom-0 left-0 h-8 w-8 rounded-bl-lg border-b-4 border-l-4 border-white" />
                    <span className="absolute bottom-0 right-0 h-8 w-8 rounded-br-lg border-b-4 border-r-4 border-white" />
                  </div>
                  <div className="pointer-events-none absolute inset-x-[18%] top-1/2 h-0.5 bg-green-400 shadow-[0_0_8px_2px_rgba(74,222,128,0.8)]" />
                </>
              )}

              {phase !== "scanning" && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#04204f]/80 text-sm font-medium text-white">
                  Scan complete
                </div>
              )}

              {phase === "scanning" && cameraError && (
                <div className="absolute inset-0 flex items-center justify-center bg-[#04204f] p-6 text-center text-sm text-white">
                  {cameraError}
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-2 rounded-xl bg-[#eaf2fd] px-4 py-3 text-sm font-medium text-[#04204f]">
              <Camera size={18} />
              Position the QR code within the frame
            </div>
          </div>

          {/* Result side */}
          <div
            className="flex flex-col rounded-xl border border-slate-200 bg-slate-50 p-4"
            aria-live="polite"
          >
            {phase === "scanning" && (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-10 text-center text-[#04204f]/60">
                <ScanLine size={40} />
                <p className="text-sm font-medium">Waiting for a QR code</p>
                <p className="text-xs">Attendance details will appear here.</p>
              </div>
            )}

            {phase === "loading" && (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 py-10 text-[#04204f]">
                <Loader2 size={36} className="animate-spin" />
                <p className="text-sm font-medium">Marking attendance…</p>
              </div>
            )}

            {phase === "error" && (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-red-200 bg-red-50 p-5 text-center">
                <XCircle size={44} className="text-red-600" />
                <p className="text-lg font-bold text-red-700">
                  Attendance not marked
                </p>
                <p className="text-sm text-red-700/80">{errorMsg}</p>
              </div>
            )}

            {phase === "success" && attendance && (
              <div className="flex flex-1 flex-col gap-4 rounded-lg border border-green-200 bg-green-50/60 p-4">
                <div className="flex flex-col items-center gap-1 text-center">
                  <CheckCircle2 size={44} className="text-green-600" />
                  <p className="text-lg font-bold text-green-700">
                    QR Code Scanned Successfully!
                  </p>
                </div>

                <div className="flex items-center gap-4 rounded-lg bg-white p-3 shadow-sm">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-[#eaf2fd] text-[#04204f]">
                    <UserRound size={36} fill="currentColor" />
                  </div>
                  <dl className="grid min-w-0 grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm text-[#04204f]">
                    <dt className="text-[#04204f]/60">Name:</dt>
                    <dd className="truncate font-semibold">
                      {attendance.name || "—"}
                    </dd>
                    <dt className="text-[#04204f]/60">Roll Number:</dt>
                    <dd className="font-semibold">
                      {attendance.roll_number || "—"}
                    </dd>
                    <dt className="text-[#04204f]/60">Date:</dt>
                    <dd className="font-semibold">
                      {formatDate(attendance.attendance_date)}
                    </dd>
                    <dt className="text-[#04204f]/60">Entry Time:</dt>
                    <dd className="font-semibold">
                      {formatTime(attendance.entry_time)}
                    </dd>
                    <dt className="text-[#04204f]/60">Status:</dt>
                    <dd>
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          STATUS_STYLES[statusKey] ||
                          "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {attendance.status || "—"}
                      </span>
                    </dd>
                  </dl>
                </div>

                <div
                  className={`flex items-center justify-center gap-3 rounded-lg px-4 py-3 ${
                    isLate
                      ? "bg-amber-100 text-amber-800"
                      : "bg-green-100 text-green-800"
                  }`}
                >
                  {isLate ? <Clock size={28} /> : <CheckCircle2 size={28} />}
                  <p className="font-bold leading-tight">
                    {result?.message || "Attendance marked successfully"}
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            {(phase === "success" || phase === "error") && (
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={resetScan}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#04204f] px-4 py-3 text-sm font-semibold text-white hover:bg-[#06306f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f0b429] focus-visible:ring-offset-2"
                >
                  <ScanLine size={18} />
                  Scan another student
                </button>
                <button
                  type="button"
                  onClick={handleExit}
                  className="flex items-center justify-center rounded-lg border-2 border-[#04204f] bg-white px-4 py-3 text-sm font-semibold text-[#04204f] hover:bg-[#eaf2fd] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f0b429] focus-visible:ring-offset-2"
                >
                  Exit
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};