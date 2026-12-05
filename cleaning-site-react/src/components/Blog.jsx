import { container, mainBtn } from "./styles";

const posts = [
  "/images/blog/img-1.jpg",
  "/images/blog/img-2.jpg",
  "/images/blog/img-3.jpg",
  "/images/blog/img-4.jpg",
].map((image) => ({
  image,
  title: "The best of web design and web design inspiration",
  excerpt:
    "All the Lorem Ipsum generators on the Internet tend to repeat predefined chunks as necessary, making this the first ...",
  date: "1/April/2018",
}));

export default function Blog() {
  return (
    <section id="blog" className="bg-[#f2f2f2] py-[100px]">
      <div className={container}>
        <div className="mb-[50px] text-center">
          <h6 className="mb-2.5 text-base font-medium uppercase">Blog</h6>
          <h2 className="text-[32px] font-semibold uppercase">Latest News</h2>
        </div>

        <div className="grid grid-cols-1 gap-[30px] min-[700px]:grid-cols-2 min-[1000px]:grid-cols-3">
          {posts.map((post) => (
            <article
              key={post.image}
              className="bg-white shadow-[0_0_30px_-4px_rgba(0,0,0,0.1)]"
            >
              <a href="#blog" className="block overflow-hidden">
                <img
                  src={post.image}
                  alt={post.title}
                  className="block w-full transition-transform duration-500 hover:scale-[1.15]"
                />
              </a>
              <div className="bg-white px-[15px] pt-[30px] pb-[15px]">
                <h3 className="mb-[15px] text-xl font-semibold text-[#222]">
                  {post.title}
                </h3>
                <p className="mb-0 border-b border-[#f7f7f7] pb-5">
                  {post.excerpt}
                </p>
                <div className="pt-[15px] text-[13px] text-[#748182]">
                  <span className="border-b border-[#aaa] font-semibold text-[#222]">
                    <a href="#blog">Read More</a>
                  </span>
                  <span className="float-right">{post.date}</span>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="pt-10 text-center">
          <a className={mainBtn} href="#blog">
            View More
          </a>
        </div>
      </div>
    </section>
  );
}
