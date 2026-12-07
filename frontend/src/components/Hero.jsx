import campusImage from "../assets/campus.jpg";

export default function Hero() {
  return (
    <section className="relative w-full min-h-[calc(100vh-88px)] sm:min-h-[calc(100vh-104px)] overflow-hidden bg-[#04204f]">
      <img
        src={campusImage}
        alt="MAIMT campus"
        className="absolute right-0 top-0 h-full w-full md:w-[62%] object-cover object-bottom"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 12%, rgba(0,0,0,0.85) 26%, black 38%)",
          maskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 12%, rgba(0,0,0,0.85) 26%, black 38%)",
        }}
      />

      <div className="absolute inset-0 bg-[#04204f]/70 md:hidden" />

      <div className="relative z-10 flex min-h-[calc(100vh-88px)] sm:min-h-[calc(100vh-104px)] flex-col justify-center px-6 md:px-16 pb-24">
        <div className="mb-8 h-1.5 w-32 rounded bg-[#f2b632]" />

        <h1 className="max-w-3xl text-4xl sm:text-5xl lg:text-7xl font-bold leading-tight text-white">
          MAIMT <span className="text-[#f2b632]">Smart Gate</span>
          <br />
          Management System
        </h1>

        <p className="mt-8 max-w-md text-lg sm:text-2xl leading-snug text-slate-300">
          A Smart Campus Entry &amp; Attendance Management Platform.
        </p>
      </div>

      <svg
        className="pointer-events-none absolute bottom-0 left-0 z-10 h-[19%] min-h-[110px] w-full"
        viewBox="0 0 1672 160"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* gold crescent: thick on the left, tapers to a point */}
        <path
          d="M0 6 C 150 -2, 380 20, 536 67 L0 67 Z"
          fill="#f2b632"
        />

        {/* navy body: its top edge continues from the gold's lower edge */}
        <path
          d="M0 44
       C 220 44, 440 50, 620 78
       C 800 106, 900 124, 1080 124
       C 1300 124, 1500 92, 1672 56
       L1672 160 L0 160 Z"
          fill="#031a42"
        />
      </svg>
    </section>
  );
}