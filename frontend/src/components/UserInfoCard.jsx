import { User } from "lucide-react";

export const UserInfoCard = ({ name, subtitle, details = [] }) => {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col items-center">
        <div className="flex h-44 w-44 items-center justify-center rounded-full border-[6px] border-[#f2b632] bg-[#04204f]">
          <User
            size={96}
            fill="white"
            strokeWidth={0}
            className="text-white"
            aria-hidden="true"
          />
        </div>

        <h1 className="mt-5 text-center text-2xl font-bold text-[#04204f]">
          {name}
        </h1>
        <p className="mt-1 text-center text-base font-medium text-[#04204f]">
          {subtitle}
        </p>
      </div>

      <hr className="my-5 border-slate-200" />

      <ul className="space-y-3 px-2 text-[#04204f]">
        {details.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-center gap-4">
            <Icon
              size={22}
              fill="currentColor"
              stroke="white"
              strokeWidth={1.5}
              className="shrink-0"
            />
            <span className="break-all text-base">{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};