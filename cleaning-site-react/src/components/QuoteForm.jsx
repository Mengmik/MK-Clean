import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext";
import { container, mainBtn } from "./styles";

const PROPERTY_OPTIONS = [
  {
    value: "Residential Building (Va'ad Bayit)",
    he: "בניין מגורים (ועד בית)",
    en: "Residential Building (Va'ad Bayit)",
  },
  { value: "Office", he: "משרד", en: "Office" },
  { value: "Boutique", he: "בוטיק / חנות", en: "Boutique" },
  { value: "Beauty Salon", he: "מכון יופי", en: "Beauty Salon" },
  { value: "Small Café", he: "בית קפה קטן", en: "Small Café" },
];

const CITY_OPTIONS = [
  { value: "Bat Yam", he: "בת ים", en: "Bat Yam" },
  { value: "Rishon LeZion", he: "ראשון לציון", en: "Rishon LeZion" },
  { value: "Rehovot", he: "רחובות", en: "Rehovot" },
  { value: "Holon", he: "חולון", en: "Holon" },
  { value: "Yavne", he: "יבנה", en: "Yavne" },
  { value: "Nes Tziona", he: "נס ציונה", en: "Nes Tziona" },
  { value: "Tel Aviv", he: "תל אביב", en: "Tel Aviv" },
  { value: "Ramat Gan", he: "רמת גן", en: "Ramat Gan" },
];

const QUOTE_CONTENT = {
  he: {
    eyebrow: "צור קשר",
    heading: "קבלו הצעת מחיר",
    namePlaceholder: "שם מלא *",
    phonePlaceholder: "טלפון / וואטסאפ ישראלי *",
    emailPlaceholder: "אימייל (אופציונלי)",
    propertyPlaceholder: "בחרו סוג נכס *",
    cityPlaceholder: "בחרו עיר / מיקום *",
    messagePlaceholder: "גודל משוער, ימים/שעות מועדפים או הערות (אופציונלי)",
    submit: "שלח הודעה",
    submitting: "שולח...",
    success: "תודה! הפנייה שלך התקבלה. נחזור אליך בהקדם.",
    error: "לא ניתן לשלוח כרגע. אנא נסו שוב או פנו אלינו בוואטסאפ.",
    invalidName: "נא להזין שם מלא (לפחות 2 תווים).",
    invalidPhone:
      "נא להזין מספר טלפון ישראלי תקין (למשל 050-1234567 או 03-1234567).",
    invalidEmail: "נא להזין כתובת אימייל תקינה.",
    invalidProperty: "נא לבחור סוג נכס.",
    invalidCity: "נא לבחור עיר.",
  },
  en: {
    eyebrow: "Contact",
    heading: "Get In Touch",
    namePlaceholder: "Name *",
    phonePlaceholder: "Israeli Phone / WhatsApp *",
    emailPlaceholder: "Email (optional)",
    propertyPlaceholder: "Select Property Type *",
    cityPlaceholder: "Select Location *",
    messagePlaceholder:
      "Approximate size, preferred days/hours, or notes (optional)",
    submit: "Send Message",
    submitting: "Sending...",
    success: "Thank You! Your request has been sent. We will reach out shortly.",
    error:
      "Could not send right now. Please try again or reach us on WhatsApp.",
    invalidName: "Please enter your name (at least 2 characters).",
    invalidPhone:
      "Please enter a valid Israeli phone number (e.g. 050-1234567 or 03-1234567).",
    invalidEmail: "Please enter a valid email address.",
    invalidProperty: "Please select a property type.",
    invalidCity: "Please select a city.",
  },
};

const empty = {
  name: "",
  phone: "",
  email: "",
  propertyType: "",
  city: "",
  message: "",
};

function normalizeIsraeliPhone(raw) {
  const cleaned = raw.replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("+972")) return `0${cleaned.slice(4)}`;
  if (cleaned.startsWith("972")) return `0${cleaned.slice(3)}`;
  return cleaned;
}

function isValidIsraeliPhone(raw) {
  const normalized = normalizeIsraeliPhone(raw);
  return /^(?:05\d{8}|0(?:[23489]\d{7}|7\d{8}))$/.test(normalized);
}

function isValidEmail(raw) {
  return /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(raw.trim());
}

function getLeadSource() {
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get("utm_source");
  const utmCampaign = params.get("utm_campaign");
  if (utmSource && utmCampaign) return `${utmSource} (${utmCampaign})`;
  if (utmSource) return utmSource;
  return "mk-clean-web";
}

export default function QuoteForm() {
  const { lang, dir } = useLanguage();
  const content = QUOTE_CONTENT[lang] || QUOTE_CONTENT.he;
  const isRtl = dir === "rtl";

  const [fields, setFields] = useState(empty);
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!alert) return undefined;
    const id = window.setTimeout(() => setAlert(null), 4000);
    return () => window.clearTimeout(id);
  }, [alert]);

  function update(event) {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  }

  async function onSubmit(event) {
    event.preventDefault();

    const nextErrors = {
      name: fields.name.trim().length < 2 ? content.invalidName : "",
      phone: !isValidIsraeliPhone(fields.phone) ? content.invalidPhone : "",
      email:
        fields.email.trim() !== "" && !isValidEmail(fields.email)
          ? content.invalidEmail
          : "",
      propertyType: fields.propertyType === "" ? content.invalidProperty : "",
      city: fields.city === "" ? content.invalidCity : "",
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    setAlert(null);

    const apiUrl =
      import.meta.env.VITE_LEAD_API_URL || "http://localhost:8000/api/leads";

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fields.name.trim(),
          phone: normalizeIsraeliPhone(fields.phone),
          email: fields.email.trim(),
          propertyType: fields.propertyType,
          city: fields.city,
          message: fields.message.trim(),
          source: getLeadSource(),
          submittedAt: new Date().toISOString(),
        }),
      });

      if (!response.ok) {
        throw new Error("Server error while sending your request.");
      }

      setFields(empty);
      setErrors({});
      setAlert({
        type: "success",
        text: content.success,
      });
    } catch {
      setAlert({
        type: "error",
        text: content.error,
      });
    } finally {
      setSubmitting(false);
    }
  }

  const fieldClass = (name) =>
    `w-full border-0 border-b-2 bg-transparent px-3 text-sm text-[#222] shadow-none transition-colors duration-300 outline-none placeholder:text-[#757575] focus:border-[#222] ${
      name === "message" ? "h-auto resize-none py-2" : "h-[3em]"
    } ${errors[name] ? "border-red-600" : "border-[#222]"}`;

  return (
    <section id="contact" className="py-[100px]">
      <div className={container}>
        <div className="mb-[50px] text-center">
          <h6 className="mb-2.5 text-base font-medium uppercase">
            {content.eyebrow}
          </h6>
          <h2 className="text-[32px] font-semibold uppercase">
            {content.heading}
          </h2>
        </div>
        <div
          className={`min-[992px]:w-10/12 ${
            isRtl
              ? "min-[992px]:mr-[8.333333%]"
              : "min-[992px]:ml-[8.333333%]"
          }`}
        >
          <form id="contact-form" method="post" onSubmit={onSubmit} noValidate>
            <input type="hidden" name="form-name" defaultValue="contactForm" />
            <div className="-mx-[15px] flex flex-wrap">
              {/* Name */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/2">
                <label htmlFor="contact-name" className="sr-only">
                  {content.namePlaceholder}
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  placeholder={content.namePlaceholder}
                  value={fields.name}
                  onChange={update}
                  className={fieldClass("name")}
                />
                {errors.name && (
                  <p className="mt-1.5 text-xs text-red-600" role="alert">
                    {errors.name}
                  </p>
                )}
              </div>

              {/* Israeli Phone / WhatsApp */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/2">
                <label htmlFor="contact-phone" className="sr-only">
                  {content.phonePlaceholder}
                </label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  dir="ltr"
                  placeholder={content.phonePlaceholder}
                  value={fields.phone}
                  onChange={update}
                  className={`${fieldClass("phone")} ${
                    isRtl ? "text-right" : "text-left"
                  }`}
                />
                {errors.phone && (
                  <p className="mt-1.5 text-xs text-red-600" role="alert">
                    {errors.phone}
                  </p>
                )}
              </div>

              {/* Email (Optional) */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/3">
                <label htmlFor="contact-email" className="sr-only">
                  {content.emailPlaceholder}
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  dir="ltr"
                  placeholder={content.emailPlaceholder}
                  value={fields.email}
                  onChange={update}
                  className={`${fieldClass("email")} ${
                    isRtl ? "text-right" : "text-left"
                  }`}
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs text-red-600" role="alert">
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Property Type */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/3">
                <label htmlFor="contact-property" className="sr-only">
                  {content.propertyPlaceholder}
                </label>
                <select
                  id="contact-property"
                  name="propertyType"
                  value={fields.propertyType}
                  onChange={update}
                  className={`${fieldClass("propertyType")} bg-white ${
                    fields.propertyType === "" ? "text-[#757575]" : "text-[#222]"
                  }`}
                >
                  <option value="">{content.propertyPlaceholder}</option>
                  {PROPERTY_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="text-[#222]"
                    >
                      {lang === "he" ? opt.he : opt.en}
                    </option>
                  ))}
                </select>
                {errors.propertyType && (
                  <p className="mt-1.5 text-xs text-red-600" role="alert">
                    {errors.propertyType}
                  </p>
                )}
              </div>

              {/* Location / City */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/3">
                <label htmlFor="contact-city" className="sr-only">
                  {content.cityPlaceholder}
                </label>
                <select
                  id="contact-city"
                  name="city"
                  value={fields.city}
                  onChange={update}
                  className={`${fieldClass("city")} bg-white ${
                    fields.city === "" ? "text-[#757575]" : "text-[#222]"
                  }`}
                >
                  <option value="">{content.cityPlaceholder}</option>
                  {CITY_OPTIONS.map((opt) => (
                    <option
                      key={opt.value}
                      value={opt.value}
                      className="text-[#222]"
                    >
                      {lang === "he" ? opt.he : opt.en}
                    </option>
                  ))}
                </select>
                {errors.city && (
                  <p className="mt-1.5 text-xs text-red-600" role="alert">
                    {errors.city}
                  </p>
                )}
              </div>

              {/* Message / Notes (Optional) */}
              <div className="mb-6 w-full px-[15px]">
                <label htmlFor="contact-message" className="sr-only">
                  {content.messagePlaceholder}
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  placeholder={content.messagePlaceholder}
                  value={fields.message}
                  onChange={update}
                  className={fieldClass("message")}
                />
              </div>

              {/* Alert + Submit */}
              <div className="w-full px-[15px] text-center">
                {alert && (
                  <p
                    className={`mb-4 px-4 py-3 text-sm ${
                      alert.type === "success"
                        ? "bg-[#d4edda] text-[#155724]"
                        : "bg-[#f8d7da] text-[#721c24]"
                    }`}
                    role="status"
                  >
                    {alert.text}
                  </p>
                )}
                <button
                  id="contact-submit"
                  type="submit"
                  disabled={submitting}
                  className={`${mainBtn} mt-[30px] cursor-pointer disabled:opacity-60`}
                >
                  {submitting ? content.submitting : content.submit}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}