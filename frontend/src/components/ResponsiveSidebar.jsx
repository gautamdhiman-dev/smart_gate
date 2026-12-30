import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";

import { Sidebar } from "./Sidebar";

const DESKTOP_QUERY = "(min-width: 768px)";

const FOCUSABLE =
  'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const ResponsiveSidebar = ({
  items = [],
  showLogout = true,
  menuLabel = "Menu",
}) => {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  const drawerRef = useRef(null);
  const openButtonRef = useRef(null);
  const closeButtonRef = useRef(null);
  const wasOpen = useRef(false);

  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);

    const handleChange = (event) => {
      if (event.matches) setOpen(false);
    };

    media.addEventListener("change", handleChange);

    return () => media.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        close();
        return;
      }

      if (event.key !== "Tab") return;

      const focusable = drawerRef.current?.querySelectorAll(FOCUSABLE);

      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, close]);

  useEffect(() => {
    if (wasOpen.current && !open) {
      openButtonRef.current?.focus();
    }

    wasOpen.current = open;
  }, [open]);

  return (
    <>
      <aside className="hidden shrink-0 overflow-y-auto md:sticky md:top-[104px] md:block md:h-[calc(100vh-104px)] md:w-64 md:self-start lg:w-[270px]">
        <Sidebar items={items} showLogout={showLogout} />
      </aside>

      <div className="sticky top-[88px] z-30 flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5 sm:top-[104px] md:hidden">
        <button
          ref={openButtonRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          aria-expanded={open}
          aria-controls="mobile-sidebar"
          className="rounded-lg p-2 text-[#04204f] transition hover:bg-slate-100"
        >
          <Menu size={24} />
        </button>

        <span className="text-base font-bold text-[#04204f]">{menuLabel}</span>
      </div>

      {/* Mobile: overlay */}
      <div
        onClick={close}
        aria-hidden="true"
        className={`fixed inset-0 z-[55] bg-black/50 transition-[opacity,visibility] duration-300 motion-reduce:transition-none md:hidden ${
          open ? "visible opacity-100" : "invisible opacity-0"
        }`}
      />

      {/* Mobile: drawer */}
      <div
        id="mobile-sidebar"
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-label={menuLabel}
        className={`fixed inset-y-0 left-0 z-[60] flex w-72 max-w-[85vw] flex-col bg-[#04204f] shadow-xl transition-[transform,visibility] duration-300 motion-reduce:transition-none md:hidden ${
          open ? "visible translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 text-white">
          <span className="text-base font-bold">{menuLabel}</span>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            aria-label="Close menu"
            className="rounded-lg p-2 transition hover:bg-white/10"
          >
            <X size={22} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <Sidebar items={items} showLogout={showLogout} />
        </div>
      </div>
    </>
  );
};