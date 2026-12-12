import { useEffect, useState } from "react";
import { container, mainBtn } from "./styles";

const PROPERTY_TYPES = [
  "Residential Building (Va'ad Bayit)",
  "Office",
  "Boutique",
  "Beauty Salon",
  "Small Café",
];

const CITIES = [
  "Bat Yam",
  "Rishon LeZion",
  "Rehovot",
  "Holon",
  "Yavne",
  "Nes Tziona",
  "Tel Aviv",
  "Ramat Gan",
];

const empty = {
  name: "",
  phone: "",
  email: "",
  propertyType: "",
  city: "",
  message: "",
};

function getLeadSource() {
  const params = new URLSearchParams(window.location.search);
  const utmSource = params.get("utm_source");
  const utmCampaign = params.get("utm_campaign");
  if (utmSource && utmCampaign) return `${utmSource} (${utmCampaign})`;
  if (utmSource) return utmSource;
  return "mk-clean-web";
}

export default function QuoteForm() {
  const [fields, setFields] = useState(empty);
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState(null); // { type: "success" | "error", text: string }
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!alert) return undefined;
    const id = window.setTimeout(() => setAlert(null), 4000);
    return () => window.clearTimeout(id);
  }, [alert]);

  function update(event) {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: false }));
  }

  async function onSubmit(event) {
    event.preventDefault();

    const phoneDigits = fields.phone.replace(/\D/g, "");
    const nextErrors = {
      name: fields.name.trim().length < 2,
      phone: phoneDigits.length < 9,
      email:
        fields.email.trim() !== "" &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email.trim()),
      propertyType: fields.propertyType === "",
      city: fields.city === "",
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
          phone: fields.phone.trim(),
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
      setAlert({
        type: "success",
        text: "Thank You! Your request has been sent. We will reach out shortly.",
      });
    } catch {
      setAlert({
        type: "error",
        text: "Could not send right now. Please try again or reach us on WhatsApp.",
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
          <h6 className="mb-2.5 text-base font-medium uppercase">Contact</h6>
          <h2 className="text-[32px] font-semibold uppercase">Get In Touch</h2>
        </div>
        <div className="min-[992px]:ml-[8.333333%] min-[992px]:w-10/12">
          <form id="contact-form" method="post" onSubmit={onSubmit} noValidate>
            <input type="hidden" name="form-name" defaultValue="contactForm" />
            <div className="-mx-[15px] flex flex-wrap">
              {/* Name */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/2">
                <label htmlFor="contact-name" className="sr-only">
                  Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  placeholder="Name *"
                  value={fields.name}
                  onChange={update}
                  className={fieldClass("name")}
                />
              </div>

              {/* Phone / WhatsApp */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/2">
                <label htmlFor="contact-phone" className="sr-only">
                  Phone / WhatsApp
                </label>
                <input
                  id="contact-phone"
                  name="phone"
                  type="tel"
                  placeholder="Phone / WhatsApp *"
                  value={fields.phone}
                  onChange={update}
                  className={fieldClass("phone")}
                />
              </div>

              {/* Email (Optional) */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/3">
                <label htmlFor="contact-email" className="sr-only">
                  Email (optional)
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  placeholder="Email (optional)"
                  value={fields.email}
                  onChange={update}
                  className={fieldClass("email")}
                />
              </div>

              {/* Property Type */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/3">
                <label htmlFor="contact-property" className="sr-only">
                  Property Type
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
                  <option value="">Select Property Type *</option>
                  {PROPERTY_TYPES.map((type) => (
                    <option key={type} value={type} className="text-[#222]">
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              {/* Location / City */}
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/3">
                <label htmlFor="contact-city" className="sr-only">
                  Select Location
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
                  <option value="">Select Location *</option>
                  {CITIES.map((city) => (
                    <option key={city} value={city} className="text-[#222]">
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              {/* Message / Notes (Optional) */}
              <div className="mb-6 w-full px-[15px]">
                <label htmlFor="contact-message" className="sr-only">
                  Approximate size, preferred schedule, or notes
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={5}
                  placeholder="Approximate size, preferred days/hours, or notes (optional)"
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
                  {submitting ? "Sending..." : "Send Message"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}