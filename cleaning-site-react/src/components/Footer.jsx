import { useLanguage } from "../context/LanguageContext";
import { container } from "./styles";

const FOOTER_CONTENT = {
  he: {
    contacts: [
      { title: "MK Clean", text: "ניקיון מקצועי לבניינים ומשרדים." },
      { title: "טלפון", text: "050-000-0000" },
      { title: "אימייל", text: "info@mkclean.co.il" },
      { title: "אזור שירות", text: "בת ים, ראשון לציון, רחובות והמרכז." },
    ],
  },
  en: {
    contacts: [
      { title: "MK Clean", text: "Professional building & office cleaning." },
      { title: "Phone No.", text: "+972-50-000-0000" },
      { title: "Email", text: "info@mkclean.co.il" },
      { title: "Service Area", text: "Bat Yam, Rishon LeZion, Rehovot & Central IL." },
    ],
  },
};

export default function Footer() {
  const { lang } = useLanguage();
  const content = FOOTER_CONTENT[lang] || FOOTER_CONTENT.he;

  return (
    <footer className="bg-[#222] py-[50px]">
      <div className={container}>
        <div className="-mx-[15px] flex flex-wrap text-center">
          {content.contacts.map((item) => (
            <div
              key={item.title}
              className="mb-6 w-full px-[15px] min-[576px]:w-1/2 min-[768px]:mb-0 min-[768px]:w-1/4"
            >
              <h5 className="mb-2 text-base font-bold text-white">
                {item.title}
              </h5>
              <p className="mb-0 text-sm text-white">{item.text}</p>
            </div>
          ))}
        </div>
      </div>
    </footer>
  );
}