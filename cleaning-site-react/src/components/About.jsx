import { container, mainBtn } from "./styles";

const socials = [
  { icon: "fa-facebook", label: "Facebook" },
  { icon: "fa-twitter", label: "Twitter" },
  { icon: "fa-dribbble", label: "Dribbble" },
  { icon: "fa-google-plus", label: "Google Plus" },
  { icon: "fa-pinterest", label: "Pinterest" },
];

export default function About() {
  function scrollToContact(event) {
    event.preventDefault();
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
  }
  return (
    <section id="about" className="py-[100px]">
      <div className={container}>
        <div className="-mx-[15px] flex flex-wrap">
          <div className="w-full px-[15px] min-[768px]:w-1/2 min-[992px]:w-5/12">
            <div className="group relative">
              <div className="absolute inset-0 hidden translate-x-[20px] translate-y-[20px] bg-[#f2f2f2] transition-all duration-500 ease-out min-[992px]:block group-hover:-translate-x-[20px] group-hover:-translate-y-[20px] group-hover:bg-[#3B75A5]" />
              <img
                src="/images/about-img.jpg"
                alt="MK Clean"
                className="relative z-[1] w-full shadow-[0_0_85px_0_rgba(0,0,0,0.14)]"
              />
            </div>
          </div>

          <div className="mt-[50px] w-full px-[15px] min-[768px]:w-1/2 min-[992px]:mt-0 min-[992px]:w-7/12">
            <div className="mb-5">
              <h2 className="text-[32px] font-semibold uppercase">About Us</h2>
              <span className="text-[19px] text-[#222]">
              Professional Cleaning Standards for Residential Buildings &amp; Offices
              </span>
            </div>
            <p className="leading-7">
              Finding a reliable cleaning service in Central Israel shouldn&apos;t
              mean chasing inconsistent contractors or worrying about last-minute
              cancellations. We built <b>MK Clean</b> with one simple standard:
              show up on time, treat every property with care, and leave every
              shared and commercial space spotless.
            </p>
            <p className="mt-4 leading-7">
              Whether you manage a residential building, a corporate office, or a
              local business such as a boutique, beauty salon, or small café
              across Bat Yam, Rishon LeZion, Rehovot, Holon, Yavne, and
              Nes Tziona, our vetted team arrives fully equipped and ready to work
              around your operating hours.
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-7">
              <li>
                <b>Vetted &amp; Insured Team:</b> Every cleaner is
                background-checked, trained on our detailed facility checklist,
                and fully insured for your building or business&apos;s peace of
                mind.
              </li>
              <li>
                <b>Commercial-Grade &amp; Eco-Safe Supplies:</b> We bring our
                own professional equipment and non-toxic products—safe for
                building residents, clients, staff, and sensitive equipment.
              </li>
              <li>
                <b>100% Satisfaction Guarantee:</b> Not happy with a specific
                area? Message us within 24 hours and we will come back to make
                it right at no extra charge.
              </li>
            </ul>
            <div className="mt-[30px]">
              {socials.map((social) => (
                <a
                  key={social.icon}
                  href="#"
                  aria-label={social.label}
                  className="mr-2.5 inline-flex h-[30px] w-[30px] items-center justify-center rounded-full border-2 border-[#222] bg-[#222] text-[15px] leading-[26px] text-white transition-all duration-200 hover:bg-transparent hover:text-[#222]"
                >
                  <i className={`fa ${social.icon}`} aria-hidden="true" />
                </a>
              ))}
            </div>
            <span className="mt-10 inline-block">
            <a className={mainBtn} href="#contact" onClick={scrollToContact}>
              Contact Us
            </a>
          </span>
          </div>
        </div>
      </div>
    </section>
  );
}
