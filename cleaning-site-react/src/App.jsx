import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Services from "./components/Services";
import Reviews from "./components/Reviews";
import HowItWorks from "./components/HowItWorks";
import Faq from "./components/Faq";
import QuoteForm from "./components/QuoteForm";
import Footer from "./components/Footer";
import AdminDashboard from "./components/AdminDashboard";
import { LanguageProvider } from "./context/LanguageContext";

export default function App() {
  if (window.location.pathname === "/admin") {
    return <AdminDashboard />;
  }

  return (
    <LanguageProvider>
      <Navbar />
      <Hero />
      <About />
      <Services />
      <Reviews />
      <HowItWorks />
      <Faq />
      <QuoteForm />
      <Footer />
    </LanguageProvider>
  );
}