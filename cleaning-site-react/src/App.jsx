import { useEffect, useState } from "react";
import { LanguageProvider } from "./context/LanguageContext";
import AdminLogin from "./components/AdminLogin";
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

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

function AppContent() {
  const [isAdminRoute, setIsAdminRoute] = useState(
    () => window.location.pathname.startsWith("/admin")
  );
  const [authChecking, setAuthChecking] = useState(true);
  const [adminEmail, setAdminEmail] = useState(null);

  useEffect(() => {
    const handlePopState = () => {
      setIsAdminRoute(window.location.pathname.startsWith("/admin"));
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const res = await fetch(`${API_BASE}/api/auth/me`, {
          credentials: "include",
        });
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          setAdminEmail(data.email);
        } else {
          setAdminEmail(null);
        }
      } catch {
        if (active) setAdminEmail(null);
      } finally {
        if (active) setAuthChecking(false);
      }
    }

    checkSession();
    return () => {
      active = false;
    };
  }, []);

  function navigateTo(path) {
    window.history.pushState({}, "", path);
    setIsAdminRoute(path.startsWith("/admin"));
  }

  async function handleLogout() {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    setAdminEmail(null);
  }

  if (isAdminRoute) {
    if (authChecking) {
      return <div className="p-8 text-center">Checking session...</div>;
    }

    if (!adminEmail) {
      return (
        <div className="min-h-screen flex flex-col justify-center gap-4 p-6">
          <AdminLogin onSuccess={(email) => setAdminEmail(email)} />
          <button
            type="button"
            onClick={() => navigateTo("/")}
            className="text-sm underline text-center"
          >
            Back to MK-Clean home
          </button>
        </div>
      );
    }

    return (
      <AdminDashboard
        adminEmail={adminEmail}
        apiBase={API_BASE}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div>
      <Navbar onNavigateAdmin={() => navigateTo("/admin")} />
      <main>
        <Hero />
        <About />
        <Services />
        <Reviews />
        <HowItWorks />
        <Faq />
        <QuoteForm apiBase={API_BASE} />
      </main>
      <Footer onNavigateAdmin={() => navigateTo("/admin")} />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}