import { useEffect, useState } from "react";
import { container, mainBtn } from "./styles";

const STATUS_OPTIONS = ["New", "Contacted", "Walkthrough", "Won", "Lost"];

function formatWhatsAppUrl(phone, name, propertyType, city) {
  const digits = phone.replace(/\D/g, "");
  const intl = digits.startsWith("0") ? `972${digits.slice(1)}` : digits;
  const text = encodeURIComponent(
    `Hi ${name}, this is MK Clean following up on your ${propertyType} inquiry in ${city}. When is a good time for a quick walkthrough?`
  );
  return `https://wa.me/${intl}?text=${text}`;
}

export default function AdminDashboard() {
  const apiUrl =
    import.meta.env.VITE_LEAD_API_URL || "http://localhost:8000/api/leads";

  const [adminKey, setAdminKey] = useState(
    () => sessionStorage.getItem("mk_admin_key") || ""
  );
  const [passwordInput, setPasswordInput] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [leads, setLeads] = useState([]);

  async function fetchLeads(keyToUse) {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(apiUrl, {
        headers: { "X-Admin-Key": keyToUse },
      });
      if (res.status === 401) {
        sessionStorage.removeItem("mk_admin_key");
        setAuthenticated(false);
        throw new Error("Invalid admin password.");
      }
      if (!res.ok) {
        throw new Error("Failed to load leads from server.");
      }
      const data = await res.json();
      setLeads(data);
      setAuthenticated(true);
      sessionStorage.setItem("mk_admin_key", keyToUse);
    } catch (err) {
      setError(err.message || "Authentication error.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (adminKey) {
      fetchLeads(adminKey);
    }
  }, []);

  function handleLogin(e) {
    e.preventDefault();
    setAdminKey(passwordInput);
    fetchLeads(passwordInput);
  }

  function handleLogout() {
    sessionStorage.removeItem("mk_admin_key");
    setAdminKey("");
    setPasswordInput("");
    setAuthenticated(false);
    setLeads([]);
  }

  async function handleUpdateLead(id, patch) {
    try {
      const res = await fetch(`${apiUrl}/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-Admin-Key": adminKey,
        },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("Update failed.");
      setLeads((prev) =>
        prev.map((lead) => (lead.id === id ? { ...lead, ...patch } : lead))
      );
    } catch (err) {
      alert(err.message || "Could not update lead.");
    }
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f4f4] px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-[400px] border border-[#e5e5e5] bg-white p-8 shadow-sm"
        >
          <span className="block text-[12px] font-medium uppercase tracking-[2px] text-[#666]">
            MK CLEAN PRIVATE
          </span>
          <h1 className="mt-1 text-[24px] font-semibold uppercase text-[#222]">
            Admin Access
          </h1>
          <input
            type="password"
            required
            placeholder="Enter Admin Secret Key"
            value={passwordInput}
            onChange={(e) => setPasswordInput(e.target.value)}
            className="mt-6 w-full border-b border-[#ccc] py-3 text-[15px] text-[#222] outline-none focus:border-[#222]"
          />
          {error && <p className="mt-3 text-[14px] text-red-700">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className={`${mainBtn} mt-6 w-full cursor-pointer text-center`}
          >
            {loading ? "VERIFYING..." : "UNLOCK DASHBOARD"}
          </button>
          <a
            href="/"
            className="mt-4 block text-center text-[13px] text-[#666] underline"
          >
            Back to Public Site
          </a>
        </form>
      </div>
    );
  }

  const totalLeads = leads.length;
  const newCount = leads.filter((l) => l.status === "New").length;
  const walkthroughCount = leads.filter(
    (l) => l.status === "Walkthrough"
  ).length;
  const wonRevenue = leads
    .filter((l) => l.status === "Won")
    .reduce((sum, l) => sum + (Number(l.monthly_value) || 0), 0);

  return (
    <div className="min-h-screen bg-[#f4f4f4] py-10">
      <div className={container}>
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#ddd] pb-6">
          <div>
            <span className="block text-[12px] font-medium uppercase tracking-[2px] text-[#666]">
              PRIVATE OPERATIONS & ADS PIPELINE
            </span>
            <h1 className="mt-1 text-[28px] font-semibold uppercase text-[#222]">
              MK Clean Admin
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => fetchLeads(adminKey)}
              className="cursor-pointer border border-[#222] bg-white px-4 py-2 text-[13px] font-medium uppercase text-[#222] hover:bg-[#222] hover:text-white"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="cursor-pointer bg-[#222] px-4 py-2 text-[13px] font-medium uppercase text-white hover:bg-black"
            >
              Lock
            </button>
          </div>
        </div>

        <div className="mb-8 grid grid-cols-2 gap-4 min-[768px]:grid-cols-4">
          <div className="border border-[#e5e5e5] bg-white p-5">
            <span className="text-[12px] uppercase tracking-wider text-[#666]">
              Total Leads
            </span>
            <p className="mt-2 text-[28px] font-bold text-[#222]">{totalLeads}</p>
          </div>
          <div className="border border-[#e5e5e5] bg-white p-5">
            <span className="text-[12px] uppercase tracking-wider text-[#666]">
              New (To Call)
            </span>
            <p className="mt-2 text-[28px] font-bold text-[#222]">{newCount}</p>
          </div>
          <div className="border border-[#e5e5e5] bg-white p-5">
            <span className="text-[12px] uppercase tracking-wider text-[#666]">
              Walkthroughs
            </span>
            <p className="mt-2 text-[28px] font-bold text-[#222]">
              {walkthroughCount}
            </p>
          </div>
          <div className="border border-[#e5e5e5] bg-white p-5">
            <span className="text-[12px] uppercase tracking-wider text-[#666]">
              Won Monthly (₪)
            </span>
            <p className="mt-2 text-[28px] font-bold text-[#222]">
              ₪{wonRevenue.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto border border-[#e5e5e5] bg-white">
          <table className="w-full border-collapse text-left text-[14px]">
            <thead>
              <tr className="border-b border-[#e5e5e5] bg-[#fafafa] text-[12px] uppercase tracking-wider text-[#555]">
                <th className="p-4">Date</th>
                <th className="p-4">Client</th>
                <th className="p-4">Property & City</th>
                <th className="p-4">Source</th>
                <th className="p-4">Notes</th>
                <th className="p-4">Status</th>
                <th className="p-4">Monthly ₪</th>
                <th className="p-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#eee]">
              {leads.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-[#666]">
                    No leads yet. Submit a test inquiry on the main page to see
                    it appear here.
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#fafafa]">
                    <td className="whitespace-nowrap p-4 text-[#666]">
                      {new Date(lead.created_at).toLocaleDateString("en-IL")}
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-[#222]">{lead.name}</div>
                      <div className="text-[13px] text-[#555]">{lead.phone}</div>
                      {lead.email && (
                        <div className="text-[12px] text-[#777]">{lead.email}</div>
                      )}
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-[#222]">
                        {lead.property_type}
                      </div>
                      <div className="text-[13px] text-[#555]">
                        {lead.city}{" "}
                        {lead.in_service_area ? "" : "(Out of Zone)"}
                      </div>
                    </td>
                    <td className="whitespace-nowrap p-4 text-[13px] text-[#555]">
                      {lead.source || "mk-clean-web"}
                    </td>
                    <td className="max-w-[220px] p-4 text-[#555]">
                      {lead.message || "—"}
                    </td>
                    <td className="p-4">
                      <select
                        value={lead.status}
                        onChange={(e) =>
                          handleUpdateLead(lead.id, { status: e.target.value })
                        }
                        className="border border-[#ccc] bg-white px-2.5 py-1.5 text-[13px] text-[#222] outline-none focus:border-[#222]"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-4">
                      <input
                        type="number"
                        min="0"
                        step="50"
                        defaultValue={lead.monthly_value || 0}
                        onBlur={(e) =>
                          handleUpdateLead(lead.id, {
                            monthly_value: Number(e.target.value) || 0,
                          })
                        }
                        className="w-24 border border-[#ccc] px-2 py-1 text-[13px] text-[#222] outline-none focus:border-[#222]"
                      />
                    </td>
                    <td className="whitespace-nowrap p-4">
                      <a
                        href={formatWhatsAppUrl(
                          lead.phone,
                          lead.name,
                          lead.property_type,
                          lead.city
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-block border border-[#222] px-3 py-1.5 text-[12px] font-medium uppercase text-[#222] transition-colors hover:bg-[#222] hover:text-white"
                      >
                        WhatsApp
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}