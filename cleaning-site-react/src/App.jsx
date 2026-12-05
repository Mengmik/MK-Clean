import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Services from "./components/Services";
import Stats from "./components/Stats";
import Portfolio from "./components/Portfolio";
import Blog from "./components/Services";
import Reviews from "./components/Reviews";
import QuoteForm from "./components/QuoteForm";
import Footer from "./components/Footer";

export default function App() {
  return (
    <>
      <Navbar />
      <Hero />
      <About />
      <Services />
      {/* <Stats /> */}
      {/* <Portfolio /> */}
      {/* <Blog /> */}
      <Reviews />
      <QuoteForm />
      <Footer />
    </>
  );
}
