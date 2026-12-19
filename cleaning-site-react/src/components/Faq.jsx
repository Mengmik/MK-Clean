import { useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { container, mainBtn } from "./styles";

const FAQ_CONTENT = {
  he: {
    eyebrow: "יש לכם שאלות?",
    heading: "שאלות נפוצות",
    introStart:
      "כל מה שוועדי בית, מנהלי משרדים ובעלי עסקים מקומיים צריכים לדעת לפני שמזמינים את ",
    introBrand: "MK Clean",
    introEnd: ".",
    cta: "שאלו אותנו ישירות",
    faqs: [
      {
        question: "האם אתם מנקים דירות פרטיות או רק בניינים ועסקים?",
        answer:
          "אנחנו מתמחים באופן בלעדי בשטחים משותפים של בנייני מגורים (לובי, חדרי מדרגות, מעליות ושטחים ציבוריים) ובחללים מסחריים כולל משרדים, בוטיקים, מכוני יופי ובתי קפה קטנים.",
      },
      {
        question: "באילו ערים במרכז הארץ אתם פועלים?",
        answer:
          "אנחנו נותנים שירות בבת ים, ראשון לציון, רחובות, חולון, יבנה, נס ציונה, תל אביב ורמת גן.",
      },
      {
        question: "האם צריך לספק חומרי ניקוי או ציוד?",
        answer:
          "לא. הצוות שלנו מגיע מצויד במלואו עם כלי עבודה מקצועיים וחומרי ניקוי לא רעילים וידידותיים לסביבה המתאימים לציוד משרדי, משטחי סלון ורצפות אבן/קרמיקה בבניינים.",
      },
      {
        question: "האם ניתן לנקות מחוץ לשעות הפעילות של העסק?",
        answer:
          "כן. למשרדים, מכוני יופי, בוטיקים ובתי קפה אנחנו מציעים לוחות זמנים גמישים בשעות הבוקר המוקדמות, הערב וסופי השבוע כדי לא להפריע לצוות או ללקוחות.",
      },
      {
        question: "האם המנקים שלכם מבוטחים ואמינים?",
        answer:
          "כל חבר צוות ב-MK Clean עובר בדיקת רקע, הדרכה על רשימת הבקרה שלנו ומבוטח באופן מלא בביטוח צד ג' ואחריות — מה שמעניק לוועדי בית ולבעלי עסקים שקט נפשי מלא.",
      },
      {
        question: "מה קורה אם אזור מסוים לא נוקה לשביעות רצוננו?",
        answer:
          "פשוט שלחו לנו הודעה בוואטסאפ או התקשרו תוך 24 שעות מהשירות, והצוות שלנו יחזור לנקות את האזור מחדש ללא כל עלות נוספת.",
      },
    ],
  },
  en: {
    eyebrow: "GOT QUESTIONS?",
    heading: "FREQUENTLY ASKED QUESTIONS",
    introStart:
      "Everything building committees, office managers, and local business owners need to know before booking with ",
    introBrand: "MK Clean",
    introEnd: ".",
    cta: "ASK US DIRECTLY",
    faqs: [
      {
        question:
          "Do you clean private apartments or only buildings and businesses?",
        answer:
          "We specialize exclusively in shared residential buildings (lobbies, stairwells, elevators, and common areas) and commercial spaces including offices, boutiques, beauty salons, and small cafés.",
      },
      {
        question: "Which cities in Central Israel do you cover?",
        answer:
          "We serve Bat Yam, Rishon LeZion, Rehovot, Holon, Yavne, Nes Tziona, Tel Aviv, and Ramat Gan.",
      },
      {
        question: "Do we need to provide cleaning supplies or equipment?",
        answer:
          "No. Our team arrives fully equipped with commercial-grade tools and non-toxic, eco-safe cleaning products suited for office electronics, salon surfaces, and building stone/tile floors.",
      },
      {
        question: "Can you clean outside of our business hours?",
        answer:
          "Yes. For offices, salons, boutiques, and cafés, we offer flexible early-morning, evening, and weekend schedules so we never disrupt your staff or customers.",
      },
      {
        question: "Are your cleaners insured and vetted?",
        answer:
          "Every MK Clean team member is background-checked, trained on our facility checklist, and fully covered by liability insurance—giving Va'ad Bayit committees and business owners complete peace of mind.",
      },
      {
        question: "What if an area isn't cleaned to our satisfaction?",
        answer:
          "Simply message us on WhatsApp or call within 24 hours of your service, and our team will return to re-clean the area at no additional cost.",
      },
    ],
  },
};

export default function Faq() {
  const { lang, dir } = useLanguage();
  const content = FAQ_CONTENT[lang] || FAQ_CONTENT.he;
  const isRtl = dir === "rtl";

  const [openIndex, setOpenIndex] = useState(0);

  const toggleFaq = (index) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section id="faq" className="bg-[#f4f4f4] py-[100px]">
      <div className={container}>
        <div className="-mx-[15px] flex flex-wrap items-start">
          {/* Title + Direct CTA */}
          <div className="mb-[40px] w-full px-[15px] min-[992px]:mb-0 min-[992px]:w-5/12">
            <span className="block text-[13px] font-medium uppercase tracking-[2px] text-[#666]">
              {content.eyebrow}
            </span>
            <h2 className="mt-2 text-[32px] font-semibold uppercase tracking-wide text-[#222]">
              {content.heading}
            </h2>
            <p className="mt-4 leading-7 text-[#555]">
              {content.introStart}
              <b>{content.introBrand}</b>
              {content.introEnd}
            </p>
            <span className="mt-8 inline-block">
              <a href="#contact" className={mainBtn}>
                {content.cta}
              </a>
            </span>
          </div>

          {/* Clean Monochrome Accordion */}
          <div className="w-full px-[15px] min-[992px]:w-7/12">
            <div className="divide-y divide-[#e5e5e5] border border-[#e5e5e5] bg-white">
              {content.faqs.map((faq, index) => {
                const isOpen = openIndex === index;
                return (
                  <div key={index}>
                    <button
                      type="button"
                      onClick={() => toggleFaq(index)}
                      aria-expanded={isOpen}
                      className={`flex w-full cursor-pointer items-center justify-between px-[25px] py-[20px] transition-colors hover:bg-[#fafafa] ${
                        isRtl ? "text-right" : "text-left"
                      }`}
                    >
                      <span
                        className={`text-[16px] font-semibold text-[#222] ${
                          isRtl ? "pl-4" : "pr-4"
                        }`}
                      >
                        {faq.question}
                      </span>
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center border border-[#222] text-[16px] font-medium text-[#222]">
                        {isOpen ? "−" : "+"}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="px-[25px] pb-[22px] text-[15px] leading-7 text-[#555]">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}