import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { container } from "./styles";

const HERO_CONTENT = {
  he: {
    title: "כל פינה, מבריקה!",
    subtitle: "שירותי ניקיון מקצועיים לבנייני מגורים ומשרדים.",
    prefix: "אנחנו דואגים ל",
    words: [
      "ניקיון משרדים",
      "ניקיון בנייני מגורים",
      "ניקיון בוטיקים",
      "ניקיון מכוני יופי",
      "ניקיון בתי קפה קטנים",
    ],
    scrollAria: "גלול לאודות",
  },
  en: {
    title: "Every Corner, Sparkling!",
    subtitle: "Professional cleaning for residential buildings & offices.",
    prefix: "We take care of",
    words: [
      "Office Cleaning",
      "Residential Building Cleaning",
      "Boutique Cleaning",
      "Beauty Salon Cleaning",
      "Small Café Cleaning",
    ],
    scrollAria: "Scroll to about",
  },
};

const TYPE_MS = 90;
const DELETE_MS = 50;
const HOLD_MS = 1400;
const GAP_MS = 300;

function RotatingWords({ words }) {
  const [wordIndex, setWordIndex] = useState(0);
  const [text, setText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [reduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  useEffect(() => {
    setWordIndex(0);
    setText("");
    setIsDeleting(false);
  }, [words]);

  useEffect(() => {
    if (reduceMotion) return undefined;

    const word = words[wordIndex % words.length];
    let delay;
    let step;

    if (!isDeleting && text === word) {
      delay = HOLD_MS;
      step = () => setIsDeleting(true);
    } else if (isDeleting && text === "") {
      delay = GAP_MS;
      step = () => {
        setIsDeleting(false);
        setWordIndex((value) => (value + 1) % words.length);
      };
    } else if (isDeleting) {
      delay = DELETE_MS;
      step = () => setText(word.slice(0, text.length - 1));
    } else {
      delay = TYPE_MS;
      step = () => setText(word.slice(0, text.length + 1));
    }

    const id = window.setTimeout(step, delay);
    return () => window.clearTimeout(id);
  }, [text, isDeleting, wordIndex, reduceMotion, words]);

  const visibleText = reduceMotion ? words[0] : text;

  return (
    <span
      className="inline-block align-top"
      aria-label={words[wordIndex % words.length]}
    >
      <b className="inline-block min-h-[1.2em] py-[0.2em] font-bold">
        {visibleText || "\u200B"}
      </b>
      {!reduceMotion && (
        <span
          aria-hidden="true"
          className="ms-0.5 inline-block h-[1em] w-0.5 translate-y-[0.15em] bg-[#aebcb9] align-top"
        />
      )}
    </span>
  );
}

export default function Hero() {
  const { lang, dir } = useLanguage();
  const content = HERO_CONTENT[lang] || HERO_CONTENT.he;
  const isRtl = dir === "rtl";

  function scrollToAbout(event) {
    event.preventDefault();
    document.getElementById("about")?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <section
      id="home"
      className="relative h-dvh w-full overflow-hidden bg-cover bg-center bg-no-repeat"
      style={{
        backgroundImage: "url('/images/background/home-banner-bg.jpg')",
      }}
    >
      <div className="absolute inset-0 z-[2] bg-black/50" />

      <div className="absolute inset-x-0 bottom-[130px] z-[11] text-white min-[768px]:bottom-[190px]">
        <div className={container}>
          <h1 className="text-[36px] leading-none font-black text-white min-[768px]:text-[66px] min-[992px]:text-[58px]">
            {content.title}
          </h1>
          <p className="mt-[22px] mb-0 font-['Raleway',sans-serif] text-[17px] leading-[1.35] text-[#eee] min-[768px]:text-[21px] min-[992px]:text-[24px]">
            <span className="inline-block py-[0.2em]">{content.subtitle}</span>
            <br />
            <span className="inline-block py-[0.2em]">{content.prefix}</span>{" "}
            <RotatingWords words={content.words} />
          </p>
        </div>
      </div>

      <div
        className={`absolute bottom-[92px] z-[11] animate-kalvin-bounce motion-reduce:animate-none min-[768px]:bottom-[165px] ${
          isRtl ? "left-[6vw]" : "right-[6vw]"
        }`}
      >
        <a
          href="#about"
          className="fa fa-chevron-down fa-2x text-white"
          aria-label={content.scrollAria}
          onClick={scrollToAbout}
        />
      </div>

      <svg
        id="home-svg"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 1400 300"
        preserveAspectRatio="none"
        className={`absolute bottom-0 left-0 z-[10] h-20 w-full min-[768px]:h-[150px] ${
          isRtl ? "-scale-x-100" : ""
        }`}
        style={{ strokeWidth: 4, stroke: "#fff" }}
      >
        <polygon
          className="fill-white"
          points="0,30 215,300 1400,-1 1400,300 0,300"
        />
      </svg>
    </section>
  );
}