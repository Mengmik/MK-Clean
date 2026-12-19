import { useEffect, useState } from "react";

const DEFAULT_API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const STATUS_OPTIONS = [
  "New",
  "Did Call",
  "Walkthrough",
  "Walkthroughs Done",
  "Deal Failed (After Walkthrough)",
  "Won",
  "Lost",
];

const CONDITION_OPTIONS = [
  "Call Now — First Outreach",
  "No Answer / Call Back Later",
  "Left Voicemail / Sent WhatsApp",
  "Reached Decision Maker — Need Details",
  "Send Initial Quote Range",
  "Walkthrough Scheduled",
  "Walkthrough Done — Preparing Final Quote",
  "Walkthrough Done — Following Up With Va'ad / Owner",
  "Price Too High",
  "Chose Another Cleaner",
  "Budget / Timing Not Right",
  "Outside Service Area",
  "Unresponsive After Follow-Ups",
  "Contract Signed — Start Date Set",
];

const NET_MIN_RATE = 0.55;
const NET_MAX_RATE = 0.88;

const DEFAULT_FINANCE = {
  monthlyNetGoalText: "15000",
  fixedMonthlyExpenseText: "0",
  yearlyNetGoalText: "180000",
};

const EMPTY_PIPELINE_ROW = {
  name: "",
  phone: "",
  email: "",
  propertyType: "Building Committee (Va'ad Bayit)",
  city: "Bat Yam",
  source: "manual-admin",
  message: "",
  status: "New",
  condition: "Call Now — First Outreach",
  monthly_value: "",
};

const EMPTY_FINANCE_ROW = {
  name: "",
  city: "Bat Yam",
  propertyType: "Commercial Office",
  phone: "050-000-0000",
  source: "manual-admin",
  initial_expense: "",
  monthly_expense_min: "",
  monthly_expense_max: "",
  deduction: "",
  expense_reason: "",
  monthly_value: "",
};

function formatWhatsAppUrl(phone, name, propertyType, city) {
  const digits = (phone || "").replace(/\D/g, "");
  const intl = digits.startsWith("0") ? `972${digits.slice(1)}` : digits;
  const text = encodeURIComponent(
    `Hi ${name}, this is MK Clean following up on your ${propertyType} inquiry in ${city}. When is a good time for a quick walkthrough?`
  );
  return `https://wa.me/${intl}?text=${text}`;
}

function getDefaultCondition(status) {
  switch (status) {
    case "Did Call":
      return "Reached Decision Maker — Need Details";
    case "Walkthrough":
      return "Walkthrough Scheduled";
    case "Walkthroughs Done":
      return "Walkthrough Done — Preparing Final Quote";
    case "Deal Failed (After Walkthrough)":
      return "Price Too High";
    case "Won":
      return "Contract Signed — Start Date Set";
    case "Lost":
      return "Unresponsive After Follow-Ups";
    default:
      return "Call Now — First Outreach";
  }
}

function formatDisplayDate(isoOrText) {
  if (!isoOrText) return "";
  const parsed = new Date(isoOrText);
  if (!Number.isNaN(parsed.getTime()) && isoOrText.includes("T")) {
    return parsed.toLocaleDateString("en-IL");
  }
  return isoOrText;
}

function numOrZero(text) {
  if (text === undefined || text === null || String(text).trim() === "") {
    return 0;
  }
  const parsed = Number(text);
  return Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
}

function formatNonZeroInput(val) {
  if (val === null || val === undefined) return "";
  const n = Number(val);
  return Number.isNaN(n) || n === 0 ? "" : String(n);
}

function buildDraftsFromLeads(rows) {
  const drafts = {};
  for (const lead of rows) {
    const isWon = lead.status === "Won";
    drafts[lead.id] = {
      status: lead.status || "New",
      condition: lead.condition || getDefaultCondition(lead.status || "New"),
      message: lead.message || "",
      dateText: isWon
        ? lead.start_date || ""
        : formatDisplayDate(lead.created_at),
      monthlyText: formatNonZeroInput(lead.monthly_value),
      sourceText: lead.source || "mk-clean-web",
      initialExpenseText: formatNonZeroInput(lead.initial_expense),
      expMinText: formatNonZeroInput(lead.monthly_expense_min),
      expMaxText: formatNonZeroInput(lead.monthly_expense_max),
      deductionText: formatNonZeroInput(lead.deduction),
      expenseReasonText: lead.expense_reason || "",
    };
  }
  return drafts;
}

function buildFinanceDraftFromApi(data) {
  const monthlyGoal =
    data?.monthly_net_goal !== undefined && data?.monthly_net_goal !== null
      ? Number(data.monthly_net_goal)
      : 15000;
  const fixedExp =
    data?.fixed_monthly_expense !== undefined &&
    data?.fixed_monthly_expense !== null
      ? Number(data.fixed_monthly_expense)
      : 0;
  const yearlyGoal =
    data?.yearly_net_goal !== undefined && data?.yearly_net_goal !== null
      ? Number(data.yearly_net_goal)
      : monthlyGoal * 12;

  return {
    monthlyNetGoalText: String(monthlyGoal),
    fixedMonthlyExpenseText: String(fixedExp),
    yearlyNetGoalText: String(yearlyGoal),
  };
}

export default function AdminDashboard({
  adminEmail,
  apiBase = DEFAULT_API_BASE,
  onLogout,
}) {
  const rawLeadsUrl = import.meta.env.VITE_LEAD_API_URL;
  const apiUrl = rawLeadsUrl || `${apiBase}/api/leads`;
  const financeApiUrl = rawLeadsUrl
    ? rawLeadsUrl.replace(/\/api\/leads\/?$/, "/api/finance/settings")
    : `${apiBase}/api/finance/settings`;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("pipeline");

  const [leads, setLeads] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [savedFinance, setSavedFinance] = useState(DEFAULT_FINANCE);
  const [financeDraft, setFinanceDraft] = useState(DEFAULT_FINANCE);

  const [showAddPipelineRow, setShowAddPipelineRow] = useState(false);
  const [newPipelineLead, setNewPipelineLead] = useState(EMPTY_PIPELINE_ROW);
  const [showAddFinanceRow, setShowAddFinanceRow] = useState(false);
  const [newFinanceClient, setNewFinanceClient] = useState(EMPTY_FINANCE_ROW);
  const [addingRow, setAddingRow] = useState(false);

  const [savingAll, setSavingAll] = useState(false);
  const [saveBanner, setSaveBanner] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  async function fetchDashboardData() {
    setLoading(true);
    setError("");
    setSaveBanner("");
    try {
      const [leadsRes, finRes] = await Promise.all([
        fetch(apiUrl, { credentials: "include" }),
        fetch(financeApiUrl, { credentials: "include" }),
      ]);

      if (leadsRes.status === 401 || finRes.status === 401) {
        onLogout?.();
        return;
      }
      if (!leadsRes.ok) {
        throw new Error("Failed to load leads from server.");
      }

      const leadsData = await leadsRes.json();
      setLeads(Array.isArray(leadsData) ? leadsData : []);
      setDrafts(buildDraftsFromLeads(Array.isArray(leadsData) ? leadsData : []));

      if (finRes.ok) {
        const finData = await finRes.json();
        const nextFin = buildFinanceDraftFromApi(finData);
        setSavedFinance(nextFin);
        setFinanceDraft(nextFin);
      }
    } catch (err) {
      setError(err.message || "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiUrl, financeApiUrl]);

  function getLeadDraft(lead) {
    return (
      drafts[lead.id] || {
        status: lead.status || "New",
        condition: lead.condition || getDefaultCondition(lead.status || "New"),
        message: lead.message || "",
        dateText:
          lead.status === "Won"
            ? lead.start_date || ""
            : formatDisplayDate(lead.created_at),
        monthlyText: formatNonZeroInput(lead.monthly_value),
        sourceText: lead.source || "mk-clean-web",
        initialExpenseText: formatNonZeroInput(lead.initial_expense),
        expMinText: formatNonZeroInput(lead.monthly_expense_min),
        expMaxText: formatNonZeroInput(lead.monthly_expense_max),
        deductionText: formatNonZeroInput(lead.deduction),
        expenseReasonText: lead.expense_reason || "",
      }
    );
  }

  function updateDraft(lead, patch) {
    setSaveBanner("");
    setDrafts((prev) => {
      const current = getLeadDraft(lead);
      const next = { ...current, ...patch };

      if (patch.status && patch.status !== current.status) {
        next.condition = getDefaultCondition(patch.status);
        if (patch.status === "Won") {
          next.dateText = lead.start_date || "";
        } else if (current.status === "Won") {
          next.dateText = formatDisplayDate(lead.created_at);
        }
      }

      return { ...prev, [lead.id]: next };
    });
  }

  function handleConditionSelect(lead, nextCond) {
    const currentStatus = getLeadDraft(lead).status;
    let nextStatus = currentStatus;
    if (nextCond === "Contract Signed — Start Date Set") {
      nextStatus = "Won";
    } else if (nextCond === "Walkthrough Scheduled") {
      nextStatus = "Walkthrough";
    } else if (nextCond.startsWith("Walkthrough Done")) {
      nextStatus = "Walkthroughs Done";
    } else if (
      [
        "Price Too High",
        "Chose Another Cleaner",
        "Budget / Timing Not Right",
      ].includes(nextCond)
    ) {
      nextStatus = "Deal Failed (After Walkthrough)";
    }

    updateDraft(lead, { condition: nextCond, status: nextStatus });
  }

  function isRowDirty(lead) {
    const d = getLeadDraft(lead);
    const isWon = d.status === "Won";
    const originalDate = isWon
      ? lead.start_date || ""
      : formatDisplayDate(lead.created_at);

    return (
      d.status !== (lead.status || "New") ||
      d.condition !==
        (lead.condition || getDefaultCondition(lead.status || "New")) ||
      d.message !== (lead.message || "") ||
      d.dateText !== originalDate ||
      d.monthlyText !== formatNonZeroInput(lead.monthly_value) ||
      d.sourceText !== (lead.source || "mk-clean-web") ||
      d.initialExpenseText !== formatNonZeroInput(lead.initial_expense) ||
      d.expMinText !== formatNonZeroInput(lead.monthly_expense_min) ||
      d.expMaxText !== formatNonZeroInput(lead.monthly_expense_max) ||
      d.deductionText !== formatNonZeroInput(lead.deduction) ||
      d.expenseReasonText !== (lead.expense_reason || "")
    );
  }

  const isFinanceSettingsDirty =
    financeDraft.monthlyNetGoalText !== savedFinance.monthlyNetGoalText ||
    financeDraft.fixedMonthlyExpenseText !==
      savedFinance.fixedMonthlyExpenseText ||
    financeDraft.yearlyNetGoalText !== savedFinance.yearlyNetGoalText;

  const dirtyLeads = leads.filter(isRowDirty);
  const totalDirtyCount = dirtyLeads.length + (isFinanceSettingsDirty ? 1 : 0);

  function buildPayloadForLead(lead, d) {
    const parsedMonthly = numOrZero(d.monthlyText);
    const parsedInitial = numOrZero(d.initialExpenseText);
    const parsedExpMin = numOrZero(d.expMinText);
    const parsedExpMax = numOrZero(d.expMaxText);
    const parsedDeduction = numOrZero(d.deductionText);
    const isWon = d.status === "Won";

    const payload = {
      status: d.status,
      condition: d.condition,
      message: d.message,
      monthly_value: parsedMonthly,
      source: d.sourceText.trim() || "mk-clean-web",
      initial_expense: parsedInitial,
      monthly_expense_min: parsedExpMin,
      monthly_expense_max: parsedExpMax,
      deduction: parsedDeduction,
      expense_reason: d.expenseReasonText,
    };

    if (isWon) {
      payload.start_date = d.dateText.trim();
    } else {
      payload.created_at = d.dateText.trim() || lead.created_at;
    }

    return { payload, parsedMonthly, isWon };
  }

  async function handleCreatePipelineRow() {
    if (!newPipelineLead.name.trim() || !newPipelineLead.phone.trim()) {
      alert("Name and Phone are required to add a new lead.");
      return;
    }

    setAddingRow(true);
    setSaveBanner("");
    try {
      const createRes = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: newPipelineLead.name.trim(),
          phone: newPipelineLead.phone.trim(),
          email: newPipelineLead.email.trim(),
          propertyType:
            newPipelineLead.propertyType.trim() || "Commercial Office",
          city: newPipelineLead.city.trim() || "Bat Yam",
          message: newPipelineLead.message.trim(),
          source: newPipelineLead.source.trim() || "manual-admin",
        }),
      });
      if (!createRes.ok) {
        throw new Error("Failed to create new lead.");
      }
      const created = await createRes.json();

      const monthlyNum = numOrZero(newPipelineLead.monthly_value);
      if (
        newPipelineLead.status !== "New" ||
        newPipelineLead.condition !== "Call Now — First Outreach" ||
        monthlyNum > 0
      ) {
        const patchRes = await fetch(`${apiUrl}/${created.lead_id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            status: newPipelineLead.status,
            condition: newPipelineLead.condition,
            monthly_value: monthlyNum,
          }),
        });
        if (patchRes.status === 401) {
          onLogout?.();
          return;
        }
        if (!patchRes.ok) {
          throw new Error("Lead created, but failed to update status/monthly.");
        }
      }

      setShowAddPipelineRow(false);
      setNewPipelineLead(EMPTY_PIPELINE_ROW);
      await fetchDashboardData();
      setSaveBanner("New lead row added.");
    } catch (err) {
      alert(err.message || "Could not add lead row.");
    } finally {
      setAddingRow(false);
    }
  }

  async function handleCreateFinanceRow() {
    if (!newFinanceClient.name.trim()) {
      alert("Client Name is required.");
      return;
    }

    setAddingRow(true);
    setSaveBanner("");
    try {
      const createRes = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: newFinanceClient.name.trim(),
          phone: newFinanceClient.phone.trim() || "050-000-0000",
          email: "",
          propertyType:
            newFinanceClient.propertyType.trim() || "Commercial Office",
          city: newFinanceClient.city.trim() || "Bat Yam",
          message: "",
          source: newFinanceClient.source.trim() || "manual-admin",
        }),
      });
      if (!createRes.ok) {
        throw new Error("Failed to create client row.");
      }
      const created = await createRes.json();

      const patchRes = await fetch(`${apiUrl}/${created.lead_id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          status: "Won",
          condition: "Contract Signed — Start Date Set",
          source: newFinanceClient.source.trim() || "manual-admin",
          initial_expense: numOrZero(newFinanceClient.initial_expense),
          monthly_expense_min: numOrZero(newFinanceClient.monthly_expense_min),
          monthly_expense_max: numOrZero(newFinanceClient.monthly_expense_max),
          deduction: numOrZero(newFinanceClient.deduction),
          expense_reason: newFinanceClient.expense_reason.trim(),
          monthly_value: numOrZero(newFinanceClient.monthly_value),
        }),
      });
      if (patchRes.status === 401) {
        onLogout?.();
        return;
      }
      if (!patchRes.ok) {
        throw new Error("Client created, but failed to save finance details.");
      }

      setShowAddFinanceRow(false);
      setNewFinanceClient(EMPTY_FINANCE_ROW);
      await fetchDashboardData();
      setSaveBanner("New Won client added to Finance table.");
    } catch (err) {
      alert(err.message || "Could not add finance row.");
    } finally {
      setAddingRow(false);
    }
  }

  async function handleSaveAll() {
    if (totalDirtyCount === 0) return;

    setSavingAll(true);
    setSaveBanner("");
    try {
      const updatedMap = {};

      for (const lead of dirtyLeads) {
        const d = getLeadDraft(lead);
        const { payload, parsedMonthly, isWon } = buildPayloadForLead(lead, d);

        const res = await fetch(`${apiUrl}/${lead.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(payload),
        });
        if (res.status === 401) {
          onLogout?.();
          return;
        }
        if (!res.ok) {
          throw new Error(`Failed to save changes for ${lead.name}.`);
        }

        const merged = { ...lead, ...payload };
        updatedMap[lead.id] = {
          merged,
          draft: {
            status: merged.status,
            condition: merged.condition,
            message: merged.message,
            dateText: isWon
              ? merged.start_date || ""
              : formatDisplayDate(merged.created_at),
            monthlyText: formatNonZeroInput(parsedMonthly),
            sourceText: merged.source || "mk-clean-web",
            initialExpenseText: formatNonZeroInput(merged.initial_expense),
            expMinText: formatNonZeroInput(merged.monthly_expense_min),
            expMaxText: formatNonZeroInput(merged.monthly_expense_max),
            deductionText: formatNonZeroInput(merged.deduction),
            expenseReasonText: merged.expense_reason || "",
          },
        };
      }

      if (isFinanceSettingsDirty) {
        const finPayload = {
          monthly_net_goal: numOrZero(financeDraft.monthlyNetGoalText),
          fixed_monthly_expense: numOrZero(financeDraft.fixedMonthlyExpenseText),
          yearly_net_goal: numOrZero(financeDraft.yearlyNetGoalText),
        };
        const finRes = await fetch(financeApiUrl, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(finPayload),
        });
        if (finRes.status === 401) {
          onLogout?.();
          return;
        }
        if (!finRes.ok) {
          throw new Error("Failed to save finance goals and fixed expenses.");
        }
        const normalizedFin = {
          monthlyNetGoalText: String(finPayload.monthly_net_goal),
          fixedMonthlyExpenseText: String(finPayload.fixed_monthly_expense),
          yearlyNetGoalText: String(finPayload.yearly_net_goal),
        };
        setSavedFinance(normalizedFin);
        setFinanceDraft(normalizedFin);
      }

      if (dirtyLeads.length > 0) {
        setLeads((prev) =>
          prev.map((row) =>
            updatedMap[row.id] ? updatedMap[row.id].merged : row
          )
        );
        setDrafts((prev) => {
          const next = { ...prev };
          for (const [idStr, item] of Object.entries(updatedMap)) {
            next[Number(idStr)] = item.draft;
          }
          return next;
        });
      }

      setSaveBanner("All changes saved to database.");
    } catch (err) {
      alert(err.message || "Could not save changes.");
    } finally {
      setSavingAll(false);
    }
  }

  function handleDiscardChanges() {
    setDrafts(buildDraftsFromLeads(leads));
    setFinanceDraft(savedFinance);
    setSaveBanner("");
  }

  async function handleDeleteLead(id) {
    setDeletingId(id);
    try {
      const res = await fetch(`${apiUrl}/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.status === 401) {
        onLogout?.();
        return;
      }
      if (!res.ok) throw new Error("Delete failed.");
      setLeads((prev) => prev.filter((lead) => lead.id !== id));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setConfirmDeleteId(null);
    } catch (err) {
      alert(err.message || "Could not delete lead from database.");
    } finally {
      setDeletingId(null);
    }
  }

  const effectiveStatus = (lead) => getLeadDraft(lead).status;
  const effectiveMonthly = (lead) => numOrZero(getLeadDraft(lead).monthlyText);

  const newCount = leads.filter((l) => effectiveStatus(l) === "New").length;
  const didCallCount = leads.filter(
    (l) => effectiveStatus(l) === "Did Call"
  ).length;
  const walkthroughCount = leads.filter(
    (l) => effectiveStatus(l) === "Walkthrough"
  ).length;
  const walkthroughDoneCount = leads.filter(
    (l) => effectiveStatus(l) === "Walkthroughs Done"
  ).length;
  const failedAfterWalkthroughCount = leads.filter(
    (l) => effectiveStatus(l) === "Deal Failed (After Walkthrough)"
  ).length;
  const wonRevenue = leads
    .filter((l) => effectiveStatus(l) === "Won")
    .reduce((sum, l) => sum + effectiveMonthly(l), 0);

  const netMin = Math.round(wonRevenue * NET_MIN_RATE);
  const netMax = Math.round(wonRevenue * NET_MAX_RATE);

  const pipelineWidgets = [
    { label: "New", hint: "Status: New", value: newCount },
    { label: "Did Call", hint: "Status: Did Call", value: didCallCount },
    {
      label: "Walkthroughs",
      hint: "Status: Walkthrough",
      value: walkthroughCount,
    },
    {
      label: "Walkthroughs Done",
      hint: "Status: Walkthroughs Done",
      value: walkthroughDoneCount,
    },
    {
      label: "Deal Failed (Post-Walkthrough)",
      hint: "Status: Deal Failed (After Walkthrough)",
      value: failedAfterWalkthroughCount,
    },
    {
      label: "Won Monthly (₪)",
      hint: "Gross & Est. Net After Tax/Costs",
      isMonthlySummary: true,
      gross: wonRevenue,
      netMin,
      netMax,
    },
  ];

  const wonLeads = leads.filter((l) => effectiveStatus(l) === "Won");
  const monthlyNetGoal = numOrZero(financeDraft.monthlyNetGoalText);
  const fixedMonthlyExpense = numOrZero(financeDraft.fixedMonthlyExpenseText);

  const wonRowsComputed = wonLeads.map((lead) => {
    const d = getLeadDraft(lead);
    const gross = numOrZero(d.monthlyText);
    const expMin = numOrZero(d.expMinText);
    const expMax = numOrZero(d.expMaxText);
    const deduction = numOrZero(d.deductionText);

    const clientNetMax = gross - expMin - deduction;
    const clientNetMin = gross - expMax - deduction;

    return {
      lead,
      d,
      gross,
      initialExpense: numOrZero(d.initialExpenseText),
      expMin,
      expMax,
      deduction,
      clientNetMin,
      clientNetMax,
    };
  });

  const clientsExpMinSum = wonRowsComputed.reduce((acc, r) => acc + r.expMin, 0);
  const clientsExpMaxSum = wonRowsComputed.reduce((acc, r) => acc + r.expMax, 0);

  const totalMonthlyExpenseMin = fixedMonthlyExpense + clientsExpMinSum;
  const totalMonthlyExpenseMax = fixedMonthlyExpense + clientsExpMaxSum;

  const totalMonthlyNetMin =
    wonRowsComputed.reduce((acc, r) => acc + r.clientNetMin, 0) -
    fixedMonthlyExpense;
  const totalMonthlyNetMax =
    wonRowsComputed.reduce((acc, r) => acc + r.clientNetMax, 0) -
    fixedMonthlyExpense;

  const totalMonthlyNetMid = (totalMonthlyNetMin + totalMonthlyNetMax) / 2;
  const progressPct =
    monthlyNetGoal > 0
      ? Math.max(0, Math.round((totalMonthlyNetMid / monthlyNetGoal) * 100))
      : 0;

  const financeWidgets = [
    {
      label: "Monthly Net Income Goal",
      hint: "Editable Target (₪)",
      isGoalInput: true,
      field: "monthlyNetGoalText",
      valueText: financeDraft.monthlyNetGoalText,
    },
    {
      label: "Progress",
      hint: "Achieved vs. Monthly Net Goal",
      value: `${progressPct}%`,
      subText: `₪${Math.round(totalMonthlyNetMid).toLocaleString()} avg of ₪${monthlyNetGoal.toLocaleString()}`,
    },
    {
      label: "Monthly Expense",
      hint: "Fixed + Client Expense Range",
      value: `₪${totalMonthlyExpenseMin.toLocaleString()} – ₪${totalMonthlyExpenseMax.toLocaleString()}`,
    },
    {
      label: "Fixed Monthly Expense",
      hint: "Editable Overhead (₪)",
      isGoalInput: true,
      field: "fixedMonthlyExpenseText",
      valueText: financeDraft.fixedMonthlyExpenseText,
    },
    {
      label: "Total Monthly Net Income",
      hint: "After Expenses & Deductions",
      value: `₪${totalMonthlyNetMin.toLocaleString()} – ₪${totalMonthlyNetMax.toLocaleString()}`,
    },
    {
      label: "Yearly Net Income Goal",
      hint: "Editable Annual Target (₪)",
      isGoalInput: true,
      field: "yearlyNetGoalText",
      valueText: financeDraft.yearlyNetGoalText,
    },
  ];

  return (
    <div dir="ltr" className="min-h-screen bg-[#f4f4f4] py-10">
      <div className="mx-auto w-full max-w-[1540px] px-5 sm:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#ddd] pb-6">
          <div>
            <span className="block text-[12px] font-medium uppercase tracking-[2px] text-[#666]">
              {activeTab === "pipeline"
                ? `PRIVATE OPERATIONS & ADS PIPELINE (${leads.length} TOTAL LEADS)`
                : `PRIVATE FINANCE & UNIT ECONOMICS (${wonLeads.length} WON CLIENTS)`}
            </span>
            <h1 className="mt-1 text-[28px] font-semibold uppercase text-[#222]">
              MK Clean Admin
            </h1>
            {adminEmail && (
              <p className="mt-0.5 text-[12px] text-[#666]">
                Signed in as {adminEmail}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={savingAll || totalDirtyCount === 0}
              className={`cursor-pointer px-4 py-2 text-[13px] font-medium uppercase transition-colors ${
                totalDirtyCount > 0
                  ? "bg-[#222] text-white hover:bg-black"
                  : "border border-[#ccc] bg-white text-[#999] disabled:cursor-default"
              }`}
            >
              {savingAll
                ? "Saving..."
                : totalDirtyCount > 0
                ? `Save Changes (${totalDirtyCount})`
                : "Save Changes"}
            </button>

            {totalDirtyCount > 0 && (
              <button
                type="button"
                onClick={handleDiscardChanges}
                disabled={savingAll}
                className="cursor-pointer border border-[#999] bg-white px-4 py-2 text-[13px] font-medium uppercase text-[#555] hover:bg-[#eee]"
              >
                Discard
              </button>
            )}

            <button
              type="button"
              onClick={fetchDashboardData}
              className="cursor-pointer border border-[#222] bg-white px-4 py-2 text-[13px] font-medium uppercase text-[#222] hover:bg-[#222] hover:text-white"
            >
              Refresh
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="cursor-pointer bg-[#222] px-4 py-2 text-[13px] font-medium uppercase text-white hover:bg-black"
            >
              Sign Out
            </button>
          </div>
        </div>

        <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-[#ddd] pb-4">
          <button
            type="button"
            onClick={() => setActiveTab("pipeline")}
            className={`cursor-pointer px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[1.5px] transition-colors ${
              activeTab === "pipeline"
                ? "bg-[#222] text-white"
                : "border border-[#ccc] bg-white text-[#444] hover:border-[#222] hover:text-[#222]"
            }`}
          >
            Operations & Ads Pipeline
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("finance")}
            className={`cursor-pointer px-5 py-2.5 text-[12px] font-semibold uppercase tracking-[1.5px] transition-colors ${
              activeTab === "finance"
                ? "bg-[#222] text-white"
                : "border border-[#ccc] bg-white text-[#444] hover:border-[#222] hover:text-[#222]"
            }`}
          >
            Finance
          </button>
        </div>

        {error && (
          <div className="mb-6 border border-red-300 bg-red-50 px-4 py-3 text-[13px] font-medium text-red-800">
            {error}
          </div>
        )}

        {saveBanner && (
          <div className="mb-6 border border-[#222] bg-white px-4 py-3 text-[13px] font-medium text-[#222]">
            {saveBanner}
          </div>
        )}

        {loading && leads.length === 0 ? (
          <div className="border border-[#e5e5e5] bg-white p-8 text-center text-sm text-[#666]">
            Loading dashboard data...
          </div>
        ) : activeTab === "pipeline" ? (
          <>
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {pipelineWidgets.map((w) => (
                <div
                  key={w.label}
                  className="flex min-h-[124px] flex-col justify-between border border-[#e5e5e5] bg-white p-5"
                >
                  <div>
                    <span className="block text-[12px] font-semibold uppercase tracking-wider text-[#222]">
                      {w.label}
                    </span>
                    <span className="mt-1 block text-[11px] text-[#777]">
                      {w.hint}
                    </span>
                  </div>
                  {w.isMonthlySummary ? (
                    <div className="mt-3">
                      <p className="text-[26px] font-bold leading-tight text-[#222]">
                        ₪{w.gross.toLocaleString()}
                        <span className="ml-1.5 text-[11px] font-medium uppercase tracking-wider text-[#666]">
                          Gross
                        </span>
                      </p>
                      <p className="mt-1 text-[12px] font-medium text-[#444]">
                        Net: ₪{w.netMin.toLocaleString()} – ₪
                        {w.netMax.toLocaleString()}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-4 text-[30px] font-bold leading-none text-[#222]">
                      {w.value}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddPipelineRow((v) => !v)}
                className="cursor-pointer bg-[#222] px-4 py-2 text-[12px] font-semibold uppercase tracking-wider text-white hover:bg-black"
              >
                {showAddPipelineRow ? "Close New Row" : "+ Add Lead Row"}
              </button>
            </div>

            <div className="overflow-x-auto border border-[#e5e5e5] bg-white">
              <table className="w-full min-w-[1440px] border-collapse text-left text-[13px]">
                <thead className="border-b border-[#e5e5e5] bg-[#fafafa] text-[11px] font-semibold uppercase tracking-wider text-[#555]">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Phone / WhatsApp</th>
                    <th className="p-3">City & Type</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Condition</th>
                    <th className="p-3">Monthly (₪)</th>
                    <th className="p-3">Source</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Notes</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {showAddPipelineRow && (
                    <tr className="border-b border-[#ddd] bg-[#fcfcfc]">
                      <td className="p-2">
                        <input
                          type="text"
                          placeholder="Full name *"
                          value={newPipelineLead.name}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              name: e.target.value,
                            }))
                          }
                          className="w-full border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          placeholder="Phone *"
                          value={newPipelineLead.phone}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              phone: e.target.value,
                            }))
                          }
                          className="w-full border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2 space-y-1">
                        <input
                          type="text"
                          placeholder="City"
                          value={newPipelineLead.city}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              city: e.target.value,
                            }))
                          }
                          className="w-full border border-[#ccc] px-2 py-1"
                        />
                        <input
                          type="text"
                          placeholder="Property type"
                          value={newPipelineLead.propertyType}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              propertyType: e.target.value,
                            }))
                          }
                          className="w-full border border-[#ccc] px-2 py-1"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          value={newPipelineLead.status}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              status: e.target.value,
                              condition: getDefaultCondition(e.target.value),
                            }))
                          }
                          className="w-full border border-[#ccc] bg-white px-2 py-1.5"
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <select
                          value={newPipelineLead.condition}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              condition: e.target.value,
                            }))
                          }
                          className="w-full border border-[#ccc] bg-white px-2 py-1.5"
                        >
                          {CONDITION_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          placeholder="0"
                          value={newPipelineLead.monthly_value}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              monthly_value: e.target.value,
                            }))
                          }
                          className="w-24 border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={newPipelineLead.source}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              source: e.target.value,
                            }))
                          }
                          className="w-28 border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2 text-xs text-[#777]">Auto</td>
                      <td className="p-2">
                        <input
                          type="text"
                          placeholder="Notes"
                          value={newPipelineLead.message}
                          onChange={(e) =>
                            setNewPipelineLead((p) => ({
                              ...p,
                              message: e.target.value,
                            }))
                          }
                          className="w-full border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          disabled={addingRow}
                          onClick={handleCreatePipelineRow}
                          className="cursor-pointer bg-[#222] px-3 py-1.5 text-xs font-semibold uppercase text-white hover:bg-black disabled:opacity-50"
                        >
                          {addingRow ? "Adding..." : "Save"}
                        </button>
                      </td>
                    </tr>
                  )}

                  {leads.map((lead) => {
                    const d = getLeadDraft(lead);
                    const dirty = isRowDirty(lead);
                    return (
                      <tr
                        key={lead.id}
                        className={`border-b border-[#eee] last:border-b-0 ${
                          dirty ? "bg-[#fffdf2]" : ""
                        }`}
                      >
                        <td className="p-3 font-medium text-[#222]">
                          <div>{lead.name}</div>
                          {lead.email && (
                            <div className="text-xs text-[#777]">
                              {lead.email}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          <div>{lead.phone}</div>
                          {lead.phone && (
                            <a
                              href={formatWhatsAppUrl(
                                lead.phone,
                                lead.name,
                                lead.propertyType || lead.service_type,
                                lead.city
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs underline text-[#444]"
                            >
                              WhatsApp
                            </a>
                          )}
                        </td>
                        <td className="p-3">
                          <div>{lead.city || "—"}</div>
                          <div className="text-xs text-[#777]">
                            {lead.propertyType || lead.service_type || "—"}
                          </div>
                        </td>
                        <td className="p-3">
                          <select
                            value={d.status}
                            onChange={(e) =>
                              updateDraft(lead, { status: e.target.value })
                            }
                            className="border border-[#ccc] bg-white px-2 py-1"
                          >
                            {STATUS_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          <select
                            value={d.condition}
                            onChange={(e) =>
                              handleConditionSelect(lead, e.target.value)
                            }
                            className="max-w-[240px] border border-[#ccc] bg-white px-2 py-1"
                          >
                            {CONDITION_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={d.monthlyText}
                            onChange={(e) =>
                              updateDraft(lead, { monthlyText: e.target.value })
                            }
                            className="w-24 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={d.sourceText}
                            onChange={(e) =>
                              updateDraft(lead, { sourceText: e.target.value })
                            }
                            className="w-28 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={d.dateText}
                            onChange={(e) =>
                              updateDraft(lead, { dateText: e.target.value })
                            }
                            className="w-28 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={d.message}
                            onChange={(e) =>
                              updateDraft(lead, { message: e.target.value })
                            }
                            className="w-48 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3 text-right">
                          {confirmDeleteId === lead.id ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                disabled={deletingId === lead.id}
                                onClick={() => handleDeleteLead(lead.id)}
                                className="cursor-pointer bg-red-700 px-2.5 py-1 text-xs text-white"
                              >
                                {deletingId === lead.id ? "..." : "Confirm"}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="cursor-pointer border border-[#ccc] px-2 py-1 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(lead.id)}
                              className="cursor-pointer border border-[#ccc] px-2.5 py-1 text-xs text-[#555] hover:border-red-700 hover:text-red-700"
                            >
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
              {financeWidgets.map((w) => (
                <div
                  key={w.label}
                  className="flex min-h-[124px] flex-col justify-between border border-[#e5e5e5] bg-white p-5"
                >
                  <div>
                    <span className="block text-[12px] font-semibold uppercase tracking-wider text-[#222]">
                      {w.label}
                    </span>
                    <span className="mt-1 block text-[11px] text-[#777]">
                      {w.hint}
                    </span>
                  </div>
                  {w.isGoalInput ? (
                    <input
                      type="number"
                      value={w.valueText}
                      onChange={(e) => {
                        setSaveBanner("");
                        setFinanceDraft((prev) => ({
                          ...prev,
                          [w.field]: e.target.value,
                        }));
                      }}
                      className="mt-3 w-full border-b border-[#222] py-1 text-[22px] font-bold text-[#222] outline-none"
                    />
                  ) : (
                    <div className="mt-3">
                      <p className="text-[24px] font-bold leading-tight text-[#222]">
                        {w.value}
                      </p>
                      {w.subText && (
                        <p className="mt-1 text-[12px] text-[#555]">
                          {w.subText}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="mb-3 flex justify-end">
              <button
                type="button"
                onClick={() => setShowAddFinanceRow((v) => !v)}
                className="cursor-pointer bg-[#222] px-4 py-2 text-[12px] font-semibold uppercase tracking-wider text-white hover:bg-black"
              >
                {showAddFinanceRow ? "Close New Row" : "+ Add Won Client"}
              </button>
            </div>

            <div className="overflow-x-auto border border-[#e5e5e5] bg-white">
              <table className="w-full min-w-[1280px] border-collapse text-left text-[13px]">
                <thead className="border-b border-[#e5e5e5] bg-[#fafafa] text-[11px] font-semibold uppercase tracking-wider text-[#555]">
                  <tr>
                    <th className="p-3">Client</th>
                    <th className="p-3">Gross (₪)</th>
                    <th className="p-3">Initial Exp (₪)</th>
                    <th className="p-3">Exp Min (₪)</th>
                    <th className="p-3">Exp Max (₪)</th>
                    <th className="p-3">Deduction (₪)</th>
                    <th className="p-3">Expense Reason</th>
                    <th className="p-3">Est. Net Range (₪)</th>
                  </tr>
                </thead>
                <tbody>
                  {showAddFinanceRow && (
                    <tr className="border-b border-[#ddd] bg-[#fcfcfc]">
                      <td className="p-2">
                        <input
                          type="text"
                          placeholder="Client name *"
                          value={newFinanceClient.name}
                          onChange={(e) =>
                            setNewFinanceClient((p) => ({
                              ...p,
                              name: e.target.value,
                            }))
                          }
                          className="w-full border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          placeholder="Gross"
                          value={newFinanceClient.monthly_value}
                          onChange={(e) =>
                            setNewFinanceClient((p) => ({
                              ...p,
                              monthly_value: e.target.value,
                            }))
                          }
                          className="w-24 border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          placeholder="Initial"
                          value={newFinanceClient.initial_expense}
                          onChange={(e) =>
                            setNewFinanceClient((p) => ({
                              ...p,
                              initial_expense: e.target.value,
                            }))
                          }
                          className="w-24 border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          placeholder="Min"
                          value={newFinanceClient.monthly_expense_min}
                          onChange={(e) =>
                            setNewFinanceClient((p) => ({
                              ...p,
                              monthly_expense_min: e.target.value,
                            }))
                          }
                          className="w-24 border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          placeholder="Max"
                          value={newFinanceClient.monthly_expense_max}
                          onChange={(e) =>
                            setNewFinanceClient((p) => ({
                              ...p,
                              monthly_expense_max: e.target.value,
                            }))
                          }
                          className="w-24 border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          placeholder="Deduction"
                          value={newFinanceClient.deduction}
                          onChange={(e) =>
                            setNewFinanceClient((p) => ({
                              ...p,
                              deduction: e.target.value,
                            }))
                          }
                          className="w-24 border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          placeholder="Reason"
                          value={newFinanceClient.expense_reason}
                          onChange={(e) =>
                            setNewFinanceClient((p) => ({
                              ...p,
                              expense_reason: e.target.value,
                            }))
                          }
                          className="w-full border border-[#ccc] px-2 py-1.5"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          disabled={addingRow}
                          onClick={handleCreateFinanceRow}
                          className="cursor-pointer bg-[#222] px-3 py-1.5 text-xs font-semibold uppercase text-white hover:bg-black disabled:opacity-50"
                        >
                          {addingRow ? "Adding..." : "Save"}
                        </button>
                      </td>
                    </tr>
                  )}

                  {wonRowsComputed.map(
                    ({
                      lead,
                      d,
                      initialExpense,
                      expMin,
                      expMax,
                      deduction,
                      clientNetMin,
                      clientNetMax,
                    }) => (
                      <tr key={lead.id} className="border-b border-[#eee]">
                        <td className="p-3 font-medium text-[#222]">
                          {lead.name}
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={d.monthlyText}
                            onChange={(e) =>
                              updateDraft(lead, { monthlyText: e.target.value })
                            }
                            className="w-24 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={initialExpense || ""}
                            onChange={(e) =>
                              updateDraft(lead, {
                                initialExpenseText: e.target.value,
                              })
                            }
                            className="w-24 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={expMin || ""}
                            onChange={(e) =>
                              updateDraft(lead, { expMinText: e.target.value })
                            }
                            className="w-24 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={expMax || ""}
                            onChange={(e) =>
                              updateDraft(lead, { expMaxText: e.target.value })
                            }
                            className="w-24 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            value={deduction || ""}
                            onChange={(e) =>
                              updateDraft(lead, {
                                deductionText: e.target.value,
                              })
                            }
                            className="w-24 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3">
                          <input
                            type="text"
                            value={d.expenseReasonText}
                            onChange={(e) =>
                              updateDraft(lead, {
                                expenseReasonText: e.target.value,
                              })
                            }
                            className="w-48 border border-[#ccc] px-2 py-1"
                          />
                        </td>
                        <td className="p-3 font-medium text-[#222]">
                          ₪{clientNetMin.toLocaleString()} – ₪
                          {clientNetMax.toLocaleString()}
                        </td>
                      </tr>
                    )
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}