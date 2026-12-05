import { container } from "./styles";

const contacts = [
  { title: "Kalvin", text: "lorem Ipsum donor sit." },
  { title: "Phone No.", text: "(+1) 123 456 7890" },
  { title: "Email", text: "info@example.com" },
  { title: "Address", text: "123 lorem ipsum New York, USA." },
];

export default function Footer() {
  return (
    <footer className="bg-[#222] py-[50px]">
      <div className={container}>
        <div className="-mx-[15px] flex flex-wrap text-center">
          {contacts.map((item) => (
            <div
              key={item.title}
              className="mb-6 w-full px-[15px] min-[576px]:w-1/2 min-[768px]:mb-0 min-[768px]:w-1/4"
            >
              <h5 className="mb-2 text-base font-bold text-white">{item.title}</h5>
              <p className="mb-0 text-sm text-white">{item.text}</p>
            </div>
          ))}
        </div>
        <div className="text-center">
          <hr className="my-4 border-0 border-t border-[#333]" />
          <p className="mb-0 pt-[30px] text-sm text-[#aaa]">
            Kalvin &copy; 2021. All Right Reserved, Designed By Cosmos-Themes.
          </p>
        </div>
      </div>
    </footer>
  );
}
