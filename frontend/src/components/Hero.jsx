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
        className="absolute bottom-0 left-0 z-10 w-full h-[110px] md:h-[150px]"
        viewBox="0 0 1440 156"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M0 4 C 120 -6, 300 12, 440 47 C 300 44, 150 40, 0 40 Z"
          fill="#f2b632"
        />
        
        <path
          d="M0 40 C 150 40, 300 44, 440 47 C 620 52, 700 100, 947 118 C 1150 130, 1320 90, 1440 53 L1440 156 L0 156 Z"
          fill="#04204f"
        />
      </svg>
    </section>
  );
}