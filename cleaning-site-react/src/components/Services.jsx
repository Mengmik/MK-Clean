import { useState } from "react";
import { container } from "./styles";

const services = [
  {
    image: "/images/blog/mk_clean_office_team.jpg",
    title: "Office Cleaning",
    excerpt: "A clean, fresh workspace every morning.",
    details:
      "We clean daily, weekly, or one-time, scheduled around your working hours so your team is never disturbed.",
    items: [
      "Desks, workstations & meeting rooms",
      "Kitchens, restrooms & shared areas",
      "Floors, glass & high-touch surfaces",
    ],
  },
  {
    image: "/images/blog/staircase_cleaning_photo.jpg",
    title: "Residential Building Cleaning",
    excerpt: "Shared spaces your residents will be proud of.",
    details:
      "We keep entrances and common areas spotless on a regular schedule, ideal for building committees and property managers.",
    items: [
      "Stairwells & lobbies",
      "Elevators, mailboxes & entrance doors",
      "Parking and garbage areas",
    ],
  },
  {
    image: "/images/blog/MKClean_branded_cleaner.jpg",
    title: "Business Center Cleaning",
    excerpt: "First impressions matter.",
    details:
      "We clean boutiques, salons, cafés, and small shops before opening or after closing, so customers always walk into a spotless space.",
    items: [
      "Storefront glass & entrances",
      "Floors, counters & customer areas",
      "Early-morning or late-night service",
    ],
  },
];

function ServiceCard({ service, id }) {
  const [open, setOpen] = useState(false);
  const detailsId = `service-details-${id}`;

  return (
    <article className="flex flex-col bg-white shadow-[0_0_30px_-4px_rgba(0,0,0,0.1)]">
      <div className="aspect-[4/3] overflow-hidden">
        <img
          src={service.image}
          alt={service.title}
          className="block h-full w-full object-cover transition-transform duration-500 hover:scale-[1.15]"
        />
      </div>

      <div className="bg-white px-[15px] pt-[30px] pb-[15px]">
        <h3 className="mb-[15px] text-xl font-semibold text-[#222] min-[700px]:min-h-14">
          {service.title}
        </h3>
        <p className="mb-0 leading-7 min-[700px]:min-h-14">{service.excerpt}</p>

        <div
          id={detailsId}
          aria-hidden={!open}
          className={`grid transition-[grid-template-rows] duration-500 ease-out motion-reduce:transition-none ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <p className="mt-2 mb-0 leading-7">{service.details}</p>
            <ul className="mt-4 list-disc space-y-1 pl-5 leading-7">
              {service.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="mt-4 text-[13px]">
              <span className="border-b border-[#aaa] font-semibold text-[#222]">
                <a href="#contact" tabIndex={open ? 0 : -1}>
                  Get a Quote
                </a>
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5 border-t border-[#f7f7f7] pt-[15px] text-[13px]">
          <button
            type="button"
            className="cursor-pointer border-0 border-b border-[#aaa] bg-transparent p-0 font-semibold text-[#222]"
            aria-expanded={open}
            aria-controls={detailsId}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? "Read less" : "Read more"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function Services() {
  return (
    <section id="services" className="bg-[#f2f2f2] py-[100px]">
      <div className={container}>
        <div className="mb-[50px] text-center">
          <h6 className="mb-2.5 text-base font-medium uppercase">Services</h6>
          <h2 className="text-[32px] font-semibold uppercase">What We Clean</h2>
        </div>

        <div className="grid grid-cols-1 items-start gap-[30px] min-[700px]:grid-cols-2 min-[1000px]:grid-cols-3">
          {services.map((service, index) => (
            <ServiceCard key={service.title} service={service} id={index} />
          ))}
        </div>
      </div>
    </section>
  );
}