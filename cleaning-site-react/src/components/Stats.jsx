import { useEffect, useRef, useState } from "react";
import { container } from "./styles";

const stats = [
  { icon: "fa-users", start: 10, count: 220, label: "Happy Clients" },
  { icon: "fa-thumbs-up", start: 20, count: 700, label: "Projects Completed" },
  { icon: "fa-edit", start: 10, count: 1100, label: "Lines Of Code" },
  { icon: "fa-trophy", start: 15, count: 160, label: "Awards Achieved" },
];

export default function Stats() {
  const sectionRef = useRef(null);
  const [values, setValues] = useState(stats.map((stat) => stat.start));

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return undefined;

    let started = false;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return;
        started = true;
        const startTime = performance.now();
        const tick = (now) => {
          const progress = Math.min(1, (now - startTime) / 2000);
          setValues(
            stats.map((stat) =>
              Math.round(stat.start + (stat.count - stat.start) * progress),
            ),
          );
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.25 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-cover bg-center bg-fixed py-[100px]"
      style={{ backgroundImage: "url('/images/background/stats-bg.jpg')" }}
    >
      <div className="absolute inset-0 z-[2] bg-black/60" />
      <div className={`${container} relative z-10`}>
        <div className="-mx-[15px] flex flex-wrap">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              className="w-full px-[15px] text-center text-white min-[768px]:w-1/2 min-[992px]:w-1/4"
            >
              <span className="mb-2.5 inline-block border-b-[3px] border-white pb-2.5 text-[30px]">
                <i className={`fa ${stat.icon}`} aria-hidden="true" />
              </span>
              <h2 className="font-extrabold text-white">{values[index]}</h2>
              <p className="mb-[30px] font-semibold text-white">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
