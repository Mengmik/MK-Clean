import { useEffect, useState } from "react";
import { container, mainBtn } from "./styles";

const empty = { name: "", email: "", message: "" };

export default function QuoteForm() {
  const [fields, setFields] = useState(empty);
  const [errors, setErrors] = useState({});
  const [alert, setAlert] = useState("");

  useEffect(() => {
    if (!alert) return undefined;
    const id = window.setTimeout(() => setAlert(""), 2300);
    return () => window.clearTimeout(id);
  }, [alert]);

  function update(event) {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: false }));
  }

  function onSubmit(event) {
    event.preventDefault();
    const nextErrors = {
      name: fields.name.trim().length < 3,
      email: fields.email.trim() === "",
      message: fields.message.trim() === "",
    };
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setFields(empty);
    setAlert("Thank You! Your message has been sent.");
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
          <form id="contact-form" method="post" onSubmit={onSubmit}>
            <input type="hidden" name="form-name" defaultValue="contactForm" />
            <div className="-mx-[15px] flex flex-wrap">
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/2">
                <label htmlFor="contact-name" className="sr-only">
                  Name
                </label>
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  minLength={3}
                  placeholder="Name"
                  value={fields.name}
                  onChange={update}
                  className={fieldClass("name")}
                />
              </div>
              <div className="mb-6 w-full px-[15px] min-[768px]:w-1/2">
                <label htmlFor="contact-email" className="sr-only">
                  Email
                </label>
                <input
                  id="contact-email"
                  name="email"
                  type="email"
                  placeholder="Email"
                  value={fields.email}
                  onChange={update}
                  className={fieldClass("email")}
                />
              </div>
              <div className="mb-6 w-full px-[15px]">
                <label htmlFor="contact-message" className="sr-only">
                  How can we help you?
                </label>
                <textarea
                  id="contact-message"
                  name="message"
                  rows={6}
                  placeholder="How can we help you?"
                  value={fields.message}
                  onChange={update}
                  className={fieldClass("message")}
                />
              </div>
              <div className="w-full px-[15px] text-center">
                {alert && (
                  <p className="mb-4 bg-[#d4edda] px-4 py-3 text-sm text-[#155724]" role="status">
                    {alert}
                  </p>
                )}
                <button id="contact-submit" type="submit" className={`${mainBtn} mt-[30px]`}>
                  Send Message
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
