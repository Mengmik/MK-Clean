import { useEffect, useState } from "react";
import { container } from "./styles";

const links = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "services", label: "Services" },
  { id: "how-it-works", label: "Process" },
  { id: "faq", label: "FAQ" },
  { id: "contact", label: "Contact" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [fixed, setFixed] = useState(false);
  const [active, setActive] = useState("home");

  useEffect(() => {
    const onScroll = () => {
      setFixed(window.scrollY > 300);

      const marker = window.scrollY + 80;
      let current = "home";
      for (const link of links) {
        const section = document.getElementById(link.id);
        if (section && section.offsetTop <= marker) current = link.id;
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

  return (
    <nav
      className={`absolute top-0 z-[999] w-full px-0 pt-[30px] pb-5 transition-all duration-500 ${
        fixed
          ? "fixed bg-white py-[13px] shadow-[0_0_18px_1px_rgba(0,0,0,0.1)]"
          : ""
      }`}
    >
      <div className={`${container} flex flex-wrap items-center justify-between`}>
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

        <div
          id="navbarCollapse"
          className={`${open ? "block" : "hidden"} w-full text-center min-[992px]:flex min-[992px]:w-auto min-[992px]:flex-1 min-[992px]:text-left ${
            fixed
              ? "bg-transparent"
              : "max-[991px]:bg-[rgba(34,34,34,0.9)]"
          }`}
        >
          <ul className="min-[992px]:ml-auto min-[992px]:flex">
            {links.map((link, index) => (
              <li
                key={link.id}
                className={`px-0 min-[992px]:px-[13px] ${
                  index === 0 ? "min-[992px]:pl-0" : ""
                } ${index === links.length - 1 ? "min-[992px]:pr-0" : ""}`}
              >
                <a
                  href={`#${link.id}`}
                  aria-current={active === link.id ? "page" : undefined}
                  className={`relative my-2.5 inline-block text-[13px] font-normal uppercase min-[992px]:my-0 ${
                    fixed ? "text-black" : "text-white"
                  } after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:transition-transform after:duration-300 ${
                    fixed ? "after:bg-black" : "after:bg-white"
                  } ${active === link.id ? "after:scale-x-100" : ""}`}
                  onClick={(event) => goTo(event, link.id)}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
}
