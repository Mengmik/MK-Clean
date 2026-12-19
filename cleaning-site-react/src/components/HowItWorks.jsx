import { useLanguage } from "../context/LanguageContext";
import { container } from "./styles";

const HOW_IT_WORKS_CONTENT = {
  he: {
    eyebrow: "תהליך פשוט",
    heading: "איך זה עובד",
    steps: [
      {
        number: "01",
        title: "מבקשים הצעת מחיר מהירה",
        description:
          "שולחים לנו את סוג הנכס (משרד, בניין מגורים, בוטיק, מכון יופי או בית קפה), גודל משוער ועיר דרך טופס יצירת הקשר או בוואטסאפ.",
      },
      {
        number: "02",
        title: "סיור ותוכנית מותאמת אישית",
        description:
          "אנחנו מאשרים מחיר קבוע ושקוף ובונים רשימת משימות מותאמת לשעות הפעילות שלכם — בוקר מוקדם, ערב או ניקיון שבועי.",
      },
      {
        number: "03",
        title: "שירות עקבי ומבריק",
        description:
          "הצוות המבוטח והאמין שלנו מגיע בזמן עם כל הציוד המקצועי והחומרים הידידותיים לסביבה — בגיבוי אחריות לשביעות רצון מלאה תוך 24 שעות.",
      },
    ],
  },
  en: {
    eyebrow: "SIMPLE PROCESS",
    heading: "HOW IT WORKS",
    steps: [
      {
        number: "01",
        title: "Request a Quick Quote",
        description:
          "Send us your property type (office, residential building, boutique, salon, or café), approximate size, and city via our contact form or WhatsApp.",
      },
      {
        number: "02",
        title: "Custom Walkthrough & Plan",
        description:
          "We confirm a transparent fixed price and build a tailored cleaning checklist around your operating hours—early morning, evening, or weekly.",
      },
      {
        number: "03",
        title: "Consistent, Spotless Service",
        description:
          "Our vetted, insured team arrives on schedule with all commercial-grade, eco-safe supplies—backed by our 24-hour satisfaction guarantee.",
      },
    ],
  },
};

export default function HowItWorks() {
  const { lang } = useLanguage();
  const content = HOW_IT_WORKS_CONTENT[lang] || HOW_IT_WORKS_CONTENT.he;

  return (
    <section id="how-it-works" className="bg-white py-[100px]">
      <div className={container}>
        <div className="mb-[60px] text-center">
          <span className="block text-[13px] font-medium uppercase tracking-[2px] text-[#666]">
            {content.eyebrow}
          </span>
          <h2 className="mt-2 text-[32px] font-semibold uppercase tracking-wide text-[#222]">
            {content.heading}
          </h2>
        </div>

        <div className="-mx-[15px] flex flex-wrap">
          {content.steps.map((step) => (
            <div
              key={step.number}
              className="mb-[30px] w-full px-[15px] min-[768px]:mb-0 min-[768px]:w-1/3"
            >
              <div className="h-full border border-[#eee] bg-[#fafafa] p-[35px] transition-all duration-300 hover:border-[#222] hover:bg-white hover:shadow-[0_10px_30px_rgba(0,0,0,0.06)]">
                <span className="block text-[36px] font-bold leading-none text-[#222]">
                  {step.number}
                </span>
                <div className="my-5 h-[2px] w-[35px] bg-[#222]" />
                <h3 className="mb-3 text-[19px] font-semibold text-[#222]">
                  {step.title}
                </h3>
                <p className="text-[15px] leading-7 text-[#555]">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}