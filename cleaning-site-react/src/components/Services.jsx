import { container } from "./styles";

const services = [
  {
    icon: "fa-laptop",
    title: "Web Design",
    text: "Lorem Ipsum is simply dummy text of the Lorem has been the industry's standard dummy text ever.",
  },
  {
    icon: "fa-gears",
    title: "Web Development",
    text: "Lorem Ipsum is simply dummy text of the Lorem has been the industry's standard dummy text ever.",
  },
  {
    icon: "fa-mobile",
    title: "Responsive Design",
    text: "Lorem Ipsum is simply dummy text of the Lorem has been the industry's standard dummy text ever.",
  },
  {
    icon: "fa-rocket",
    title: "Branding Identity",
    text: "Lorem Ipsum is simply dummy text of the Lorem has been the industry's standard dummy text ever.",
  },
  {
    icon: "fa-pencil",
    title: "Creative Design",
    text: "Lorem Ipsum is simply dummy text of the Lorem has been the industry's standard dummy text ever.",
  },
  {
    icon: "fa-support",
    title: "Support",
    text: "Lorem Ipsum is simply dummy text of the Lorem has been the industry's standard dummy text ever.",
  },
];

export default function Services() {
  return (
    <section id="services" className="bg-[#f2f2f2] pt-[100px] pb-[50px]">
      <div className={container}>
        <div className="mb-[50px] text-center">
          <h6 className="mb-2.5 text-base font-medium uppercase">Services</h6>
          <h2 className="text-[32px] font-semibold uppercase">What I Can Do</h2>
        </div>
        <div className="-mx-[15px] flex flex-wrap">
          {services.map((service) => (
            <div
              key={service.title}
              className="w-full px-[15px] min-[768px]:w-1/3"
            >
              <div className="group mb-[50px] text-center">
                <span className="mb-5 inline-flex h-20 w-20 items-center justify-center rounded-full border border-[#e3e3e3] text-[30px] text-[#222] transition-all duration-500 group-hover:border-[#f2f2f2] group-hover:shadow-[0_5px_30px_#e3e3e3]">
                  <i className={`fa ${service.icon}`} aria-hidden="true" />
                </span>
                <h4 className="mb-4 text-lg font-bold uppercase">
                  {service.title}
                </h4>
                <p>{service.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
