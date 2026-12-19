import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { container } from "./styles";

const NAV_LABELS = {
  he: {
    home: "ראשי",
    about: "אודות",
    services: "שירותים",
    "how-it-works": "תהליך",
    faq: "שאלות נפוצות",
    contact: "צור קשר",
    toggleLabel: "בחירת שפה",
  },
  en: {
    home: "Home",
    about: "About",
    services: "Services",
    "how-it-works": "Process",
    faq: "FAQ",
    contact: "Contact",
    toggleLabel: "Language",
  },
};

const linkIds = ["home", "about", "services", "how-it-works", "faq", "contact"];

export default function Navbar() {
  const { lang, setLang, dir } = useLanguage();
  const labels = NAV_LABELS[lang] || NAV_LABELS.he;

  const [open, setOpen] = useState(false);
  const [fixed, setFixed] = useState(false);
  const [active, setActive] = useState("home");

  useEffect(() => {
    const onScroll = () => {
      setFixed(window.scrollY > 300);

      const marker = window.scrollY + 80;
      let current = "home";
      for (const id of linkIds) {
        const section = document.getElementById(id);
        if (section && section.offsetTop <= marker) current = id;
      }
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      if (atBottom) current = "contact";
      setActive(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function goTo(event, id) {
    event.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setOpen(false);
  }

  const bar = fixed ? "bg-black" : "bg-white";
  const isRtl = dir === "rtl";

  return (
    <nav
      className={`absolute top-0 z-[999] w-full px-0 pt-[30px] pb-5 transition-all duration-500 ${
        fixed
          ? "fixed bg-white py-[13px] shadow-[0_0_18px_1px_rgba(0,0,0,0.1)]"
          : ""
      }`}
    >
      <div className={`${container} flex flex-wrap items-center justify-between gap-4`}>
        <a
          href="#home"
          className={`font-['Poppins',sans-serif] ${
            fixed ? "text-black" : "text-white"
          }`}
          onClick={(event) => goTo(event, "home")}
        >
          <div className="flex flex-col items-start leading-[0.85]">
            <span className="text-[42px] font-extrabold tracking-[-2px]">
              MK
            </span>
            <span className="text-[34px] font-normal tracking-[-1px]">
              Clean
            </span>
          </div>
        </a>

        <div className="flex items-center gap-3 min-[992px]:order-3">
          <label htmlFor="lang-select" className="sr-only">
            {labels.toggleLabel}
          </label>
          <select
            id="lang-select"
            dir="ltr"
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            aria-label={labels.toggleLabel}
            className={`cursor-pointer border px-2.5 py-1 text-[12px] font-semibold outline-none transition-colors ${
              fixed
                ? "border-[#222] bg-white text-[#222]"
                : "border-white/70 bg-black/40 text-white"
            }`}
          >
            <option value="he" className="bg-white text-[#222]">
              עברית
            </option>
            <option value="en" className="bg-white text-[#222]">
              English
            </option>
          </select>

          <button
            type="button"
            className="inline-flex cursor-pointer flex-col justify-center border-0 bg-transparent p-2 min-[992px]:hidden"
            aria-controls="navbarCollapse"
            aria-expanded={open}
            aria-label="Toggle navigation"
            onClick={() => setOpen((value) => !value)}
          >
            <span className={`mb-1.5 block h-0.5 w-6 ${bar}`} />
            <span className={`mb-1.5 block h-0.5 w-6 ${bar}`} />
            <span className={`block h-0.5 w-6 ${bar}`} />
          </button>
        </div>

        <div
          id="navbarCollapse"
          className={`${open ? "block" : "hidden"} w-full min-[992px]:order-2 min-[992px]:flex min-[992px]:w-auto min-[992px]:flex-1 ${
            isRtl
              ? "text-right min-[992px]:text-right"
              : "text-left min-[992px]:text-left"
          } ${
            fixed
              ? "bg-transparent"
              : "max-[991px]:bg-[rgba(34,34,34,0.9)]"
          }`}
        >
          <ul
            className={`flex flex-col min-[992px]:flex-row ${
              isRtl ? "min-[992px]:mr-auto" : "min-[992px]:ml-auto"
            }`}
          >
            {linkIds.map((id, index) => (
              <li
                key={id}
                className={`px-0 min-[992px]:px-[13px] ${
                  index === 0 ? (isRtl ? "min-[992px]:pr-0" : "min-[992px]:pl-0") : ""
                } ${
                  index === linkIds.length - 1
                    ? isRtl
                      ? "min-[992px]:pl-0"
                      : "min-[992px]:pr-0"
                    : ""
                }`}
              >
                <a
                  href={`#${id}`}
                  aria-current={active === id ? "page" : undefined}
                  className={`relative my-2.5 inline-block text-[13px] font-normal uppercase min-[992px]:my-0 ${
                    fixed ? "text-black" : "text-white"
                  } after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:transition-transform after:duration-300 ${
                    fixed ? "after:bg-black" : "after:bg-white"
                  } ${active === id ? "after:scale-x-100" : ""}`}
                  onClick={(event) => goTo(event, id)}
                >
                  {labels[id]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
}