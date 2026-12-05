import { useEffect, useState } from "react";
import { container } from "./styles";

const filters = [
  { id: "all", label: "All" },
  { id: "design", label: "Web Design" },
  { id: "application", label: "Applications" },
  { id: "development", label: "Development" },
];

const projects = [
  {
    src: "/images/portfolio/img-1.jpg",
    title: "Application",
    tags: ["application"],
  },
  {
    src: "/images/portfolio/img-2.jpg",
    title: "Web Design",
    tags: ["design"],
  },
  {
    src: "/images/portfolio/img-3.jpg",
    title: "Application",
    tags: ["development"],
  },
  {
    src: "/images/portfolio/img-4.jpg",
    title: "Development",
    tags: ["design", "development"],
  },
  {
    src: "/images/portfolio/img-5.jpg",
    title: "Web Design",
    tags: ["development", "application"],
  },
  {
    src: "/images/portfolio/img-6.jpg",
    title: "Web Design",
    tags: ["application", "development"],
  },
];

export default function Portfolio() {
  const [filter, setFilter] = useState("all");
  const [active, setActive] = useState(null);

  const visible =
    filter === "all"
      ? projects
      : projects.filter((project) => project.tags.includes(filter));

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setActive(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  return (
    <section id="works" className="pt-[100px] pb-[70px]">
      <div className={container}>
        <div className="mb-[50px] text-center">
          <h6 className="mb-2.5 text-base font-medium uppercase">Portfolio</h6>
          <h2 className="text-[32px] font-semibold uppercase">
            Work I Have Done
          </h2>
        </div>

        <ul className="mb-10 text-center">
          {filters.map((item, index) => (
            <li
              key={item.id}
              className="relative mr-5 mb-2 inline-block font-['Raleway',sans-serif] text-sm text-[#222] uppercase last:mr-0"
            >
              {index < filters.length - 1 && (
                <span
                  className="pointer-events-none absolute -right-[15px] font-normal"
                  aria-hidden="true"
                >
                  /
                </span>
              )}
              <button
                type="button"
                className={`cursor-pointer border-0 bg-transparent p-0 uppercase ${
                  filter === item.id ? "font-semibold" : "font-normal"
                }`}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="-mx-[15px] flex flex-wrap">
          {visible.map((project) => (
            <div
              key={project.src}
              className="mb-[30px] w-full px-[15px] min-[768px]:w-1/2 min-[992px]:w-1/3"
            >
              <div className="group relative overflow-hidden">
                <img src={project.src} alt={project.title} className="block w-full" />
                <div className="pointer-events-none absolute inset-2.5 scale-[0.8] bg-white/90 opacity-0 transition-all duration-500 group-hover:scale-100 group-hover:opacity-100" />
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
                  <h6 className="-translate-y-2.5 text-sm font-extrabold tracking-[1px] uppercase opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
                    {project.title}
                  </h6>
                  <a
                    href={project.src}
                    className="mt-[30px] inline-block h-10 w-10 translate-y-2.5 rounded-[20%] bg-white text-[22px] leading-10 text-[#222] opacity-0 shadow-[0_0_10px_rgba(0,0,0,0.45)] transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100"
                    aria-label={`View ${project.title}`}
                    onClick={(event) => {
                      event.preventDefault();
                      setActive(project);
                    }}
                  >
                    <i className="fa fa-search" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {active && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 p-6"
          role="dialog"
          aria-modal="true"
          aria-label={active.title}
          onClick={() => setActive(null)}
        >
          <img
            src={active.src}
            alt={active.title}
            className="h-auto max-h-[85vh] w-auto max-w-full"
          />
        </div>
      )}
    </section>
  );
}
