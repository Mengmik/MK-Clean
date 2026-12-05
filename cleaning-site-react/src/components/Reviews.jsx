import { useEffect, useState } from "react";
import { container } from "./styles";

const reviews = [
  {
    name: "Mr John Doe",
    role: "Creative Director",
    image: "/images/testimonial/img-1.jpg",
    quote:
      "Dolor facilis veritatis doloremque dicta eos Voluptate earum nulla ad et esse Saepe asperiores nisi facere ipsam corporis. Dolorem praesentium tenetur tempore dolorem illum autem? Veritatis fuga quasi sunt tenetur. Expedita id eaque incidunt beatae nesciunt! In similique exercitationem tempore excepturi placeat Nostrum ducimus dicta temporibus quas!",
  },
  {
    name: "Mr John Doe",
    role: "Creative Director",
    image: "/images/testimonial/img-1.jpg",
    quote:
      "Dolor facilis veritatis doloremque dicta eos Voluptate earum nulla ad et esse Saepe asperiores nisi facere ipsam corporis. Dolorem praesentium tenetur tempore dolorem illum autem? Veritatis fuga quasi sunt tenetur. Expedita id eaque incidunt beatae nesciunt! In similique exercitationem tempore excepturi placeat Nostrum ducimus dicta temporibus quas!",
  },
  {
    name: "Mr John Doe",
    role: "Creative Director",
    image: "/images/testimonial/img-1.jpg",
    quote:
      "Dolor facilis veritatis doloremque dicta eos Voluptate earum nulla ad et esse Saepe asperiores nisi facere ipsam corporis. Dolorem praesentium tenetur tempore dolorem illum autem? Veritatis fuga quasi sunt tenetur. Expedita id eaque incidunt beatae nesciunt! In similique exercitationem tempore excepturi placeat Nostrum ducimus dicta temporibus quas!",
  },
];

export default function Reviews() {
  const [index, setIndex] = useState(0);
  const review = reviews[index];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return undefined;
    const id = window.setInterval(() => {
      setIndex((value) => (value + 1) % reviews.length);
    }, 5000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section
      id="reviews"
      className="relative overflow-hidden bg-cover bg-center bg-fixed py-[100px]"
      style={{
        backgroundImage: "url('/images/background/testimonials-bg.jpg')",
      }}
    >
      <div className="absolute inset-0 z-[2] bg-black/60" />
      <div className={`${container} relative z-10`}>
        <div className="min-[992px]:ml-[8.333333%] min-[992px]:w-10/12">
          <figure className="text-center">
            <img
              src={review.image}
              alt={review.name}
              className="mx-auto mb-[15px] h-[120px] w-[120px] rounded-full object-cover"
            />
            <h5 className="mt-5 mb-[5px] text-2xl font-semibold text-white">
              {review.name}
            </h5>
            <span className="mb-5 block text-sm font-semibold text-white">
              {review.role}
            </span>
            <blockquote>
              <p className="mb-0 text-white [word-spacing:2px]">{review.quote}</p>
            </blockquote>
          </figure>
          <div className="mt-8 flex justify-center gap-2">
            {reviews.map((item, itemIndex) => (
              <button
                key={`${item.name}-${itemIndex}`}
                type="button"
                aria-label={`Show review ${itemIndex + 1}`}
                className={`h-2.5 w-5 cursor-pointer rounded-full border-0 p-0 ${
                  itemIndex === index ? "bg-[#869791]" : "bg-[#d6d6d6]"
                }`}
                onClick={() => setIndex(itemIndex)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
