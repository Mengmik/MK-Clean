import { container, mainBtn } from "./styles";

const socials = [
  { icon: "fa-facebook", label: "Facebook" },
  { icon: "fa-twitter", label: "Twitter" },
  { icon: "fa-dribbble", label: "Dribbble" },
  { icon: "fa-google-plus", label: "Google Plus" },
  { icon: "fa-pinterest", label: "Pinterest" },
];

export default function About() {
  return (
    <section id="about" className="py-[100px]">
      <div className={container}>
        <div className="-mx-[15px] flex flex-wrap">
          <div className="w-full px-[15px] min-[768px]:w-1/2 min-[992px]:w-5/12">
            <div className="relative">
              <div className="absolute -bottom-[10%] -left-[10%] hidden h-full w-full bg-[#f2f2f2] min-[992px]:block" />
              <img
                src="/images/about-img.jpg"
                alt="Kalvin Doe"
                className="relative z-[1] w-full shadow-[0_0_85px_0_rgba(0,0,0,0.14)]"
              />
            </div>
          </div>

          <div className="mt-[50px] w-full px-[15px] min-[768px]:w-1/2 min-[992px]:mt-0 min-[992px]:w-7/12">
            <div className="mb-5">
              <h2 className="text-[32px] font-semibold uppercase">About Me.</h2>
              <span className="text-[19px] text-[#222]">
                UI/UX Designer &amp; Web Developer
              </span>
            </div>
            <p className="leading-7">
              I&apos;m <b>Kalvin Doe</b> Lorem Ipsum is simply dummy text of the
              printing and typesetting industry. Lorem Ipsum has been the
              industry&apos;s standard dummy text ever since the 1500s, when an
              unknown printer took a galley of type and scrambled it to specimen
              book.
            </p>
            <p className="leading-7">
              It is a long established fact that a reader will be distracted by
              the readable content of a page when looking at its layout. The
              point of using Lorem Ipsum is that it has a more-or-less normal
              distribution of letters, as opposed to using &apos;Content here,
              content here&apos;, making it look like readable English.
            </p>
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
              <a className={mainBtn} href="#">
                Download CV
              </a>
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
