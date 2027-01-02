import React, { useEffect, useMemo, useState } from "react";

const STORAGE_KEY = "ministry_tracker_v1";

const DEFAULT_STATE = {
  settings: {
    name: "Publisher",
    role: "Publisher", // Publisher | Auxiliary Pioneer | Regular Pioneer
    goalHours: 0,
    theme: "system", // light | dark | system
    language: "tl", // tl | en
    dateFormat: "YYYY-MM-DD",
    timeFormat: "12h",
    reminderEnabled: true,
    reminderDaysBefore: 2,
  },
  logs: [], // { id, date, type, minutes, placements, notes }
  studies: [], // { id, name, area, contact, publication, lastVisit, notes, active }
};

const TEXT = {
  tl: {
    appTitle: "Ministry Tracker",
    home: "Home",
    timer: "Timer",
    studies: "Studies",
    report: "Report",
    settings: "Settings",
    totalHours: "Kabuuang Oras",
    bibleStudies: "Bible Studies",
    placements: "Placements",
    startTimer: "Simulan ang Timer",
    pauseTimer: "I-pause",
    saveSession: "I-save ang Session",
    resetTimer: "I-reset",
    manualLog: "Manual na Log",
    date: "Petsa",
    serviceType: "Uri ng Ministry",
    minutes: "Minuto",
    save: "I-save",
    addStudy: "Magdagdag ng Bible Study",
    name: "Pangalan",
    area: "Lugar / Area",
    contact: "Contact / Notes",
    publication: "Pinag-aaralan",
    copyReport: "Kopyahin ang Report",
    copied: "Nakopya na!",
    exportJson: "I-export (JSON)",
    importJson: "I-import (JSON)",
    resetAll: "I-reset ang Lahat ng Data",
    theme: "Tema",
    light: "Light",
    dark: "Dark",
    system: "System",
    language: "Wika",
    role: "Privilege / Role",
    goalHours: "Monthly Hour Goal",
    dateFormat: "Format ng Petsa",
    timeFormat: "Format ng Oras",
    reminder: "Paalala bago matapos ang buwan",
    daysBefore: "Araw bago matapos ang buwan",
    noLogs: "Wala pang naitalang oras sa buwang ito.",
    noStudies: "Wala pang naka-save na Bible study.",
  },
  en: {
    appTitle: "Ministry Tracker",
    home: "Home",
    timer: "Timer",
    studies: "Studies",
    report: "Report",
    settings: "Settings",
    totalHours: "Total Hours",
    bibleStudies: "Bible Studies",
    placements: "Placements",
    startTimer: "Start Timer",
    pauseTimer: "Pause",
    saveSession: "Save Session",
    resetTimer: "Reset",
    manualLog: "Manual Log",
    date: "Date",
    serviceType: "Ministry Type",
    minutes: "Minutes",
    save: "Save",
    addStudy: "Add Bible Study",
    name: "Name",
    area: "Area / Address",
    contact: "Contact / Notes",
    publication: "Publication",
    copyReport: "Copy Report",
    copied: "Copied!",
    exportJson: "Export (JSON)",
    importJson: "Import (JSON)",
    resetAll: "Reset All Data",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    system: "System",
    language: "Language",
    role: "Privilege / Role",
    goalHours: "Monthly Hour Goal",
    dateFormat: "Date Format",
    timeFormat: "Time Format",
    reminder: "Month-end report reminder",
    daysBefore: "Days before month ends",
    noLogs: "No hours logged for this month yet.",
    noStudies: "No Bible studies saved yet.",
  },
};

function formatMonthInput(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function formatDuration(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

function formatClock(seconds) {
  const h = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const s = String(seconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function formatDisplayDate(isoDate, dateFormat = "YYYY-MM-DD") {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-");
  if (dateFormat === "MM/DD/YYYY") return `${m}/${d}/${y}`;
  if (dateFormat === "DD/MM/YYYY") return `${d}/${m}/${y}`;
  return `${y}-${m}-${d}`;
}

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return DEFAULT_STATE;
      const parsed = JSON.parse(saved);
      return {
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        studies: Array.isArray(parsed.studies) ? parsed.studies : [],
      };
    } catch {
      return DEFAULT_STATE;
    }
  });

  const [tab, setTab] = useState("home");
  const [selectedMonth, setSelectedMonth] = useState(() => formatMonthInput());
  const [copied, setCopied] = useState(false);

  // Timer state
  const [running, setRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerType, setTimerType] = useState("House-to-House");
  const [timerNotes, setTimerNotes] = useState("");

  // Manual log state
  const [logDate, setLogDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [logType, setLogType] = useState("House-to-House");
  const [logMinutes, setLogMinutes] = useState("60");
  const [logPlacements, setLogPlacements] = useState("0");
  const [logNotes, setLogNotes] = useState("");

  // Study form state
  const [studyName, setStudyName] = useState("");
  const [studyArea, setStudyArea] = useState("");
  const [studyContact, setStudyContact] = useState("");
  const [studyPub, setStudyPub] = useState("");
  const [studyNotes, setStudyNotes] = useState("");

  const t = TEXT[state.settings.language] || TEXT.tl;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    const theme = state.settings.theme;
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const useDark = theme === "dark" || (theme === "system" && prefersDark);
    root.classList.toggle("dark", useDark);
  }, [state.settings.theme]);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setElapsedSec((prev) => prev + 1), 1000);
    return () => clearInterval(id);
  }, [running]);

  const monthLogs = useMemo(
    () => state.logs.filter((l) => l.date.startsWith(selectedMonth)),
    [state.logs, selectedMonth]
  );

  const totalMinutes = useMemo(
    () => monthLogs.reduce((acc, l) => acc + Number(l.minutes || 0), 0),
    [monthLogs]
  );

  const totalPlacements = useMemo(
    () => monthLogs.reduce((acc, l) => acc + Number(l.placements || 0), 0),
    [monthLogs]
  );

  const activeStudiesCount = useMemo(
    () => state.studies.filter((s) => s.active !== false).length,
    [state.studies]
  );

  const daysLeftInMonth = useMemo(() => {
    const [y, m] = selectedMonth.split("-").map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    const today = new Date();
    if (today.getFullYear() === y && today.getMonth() + 1 === m) {
      return Math.max(0, lastDay - today.getDate());
    }
    return null;
  }, [selectedMonth]);

  const reportText = useMemo(() => {
    const lines = [
      `Ministry Report — ${selectedMonth}`,
      `Name: ${state.settings.name || "-"}`,
      `Role: ${state.settings.role}`,
      `Hours: ${formatDuration(totalMinutes)}`,
      `Bible Studies: ${activeStudiesCount}`,
      `Placements: ${totalPlacements}`,
    ];
    return lines.join("\n");
  }, [selectedMonth, state.settings, totalMinutes, activeStudiesCount, totalPlacements]);

  function addLog({ date, type, minutes, placements = 0, notes = "" }) {
    const mins = Math.max(1, Number(minutes) || 0);
    const entry = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      date,
      type,
      minutes: mins,
      placements: Math.max(0, Number(placements) || 0),
      notes: notes.trim(),
    };
    setState((prev) => ({ ...prev, logs: [entry, ...prev.logs] }));
  }

  function handleManualSubmit(e) {
    e.preventDefault();
    addLog({
      date: logDate,
      type: logType,
      minutes: logMinutes,
      placements: logPlacements,
      notes: logNotes,
    });
    setLogNotes("");
    setLogPlacements("0");
  }

  function handleSaveTimer() {
    const mins = Math.max(1, Math.round(elapsedSec / 60));
    addLog({
      date: new Date().toISOString().slice(0, 10),
      type: timerType,
      minutes: mins,
      notes: timerNotes,
    });
    setRunning(false);
    setElapsedSec(0);
    setTimerNotes("");
    setTab("home");
  }

  function handleAddStudy(e) {
    e.preventDefault();
    if (!studyName.trim()) return;
    const item = {
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()),
      name: studyName.trim(),
      area: studyArea.trim(),
      contact: studyContact.trim(),
      publication: studyPub.trim(),
      lastVisit: new Date().toISOString().slice(0, 10),
      notes: studyNotes.trim(),
      active: true,
    };
    setState((prev) => ({ ...prev, studies: [item, ...prev.studies] }));
    setStudyName("");
    setStudyArea("");
    setStudyContact("");
    setStudyPub("");
    setStudyNotes("");
  }

  function toggleStudyActive(id) {
    setState((prev) => ({
      ...prev,
      studies: prev.studies.map((s) => (s.id === id ? { ...s, active: !s.active } : s)),
    }));
  }

  function deleteStudy(id) {
    setState((prev) => ({
      ...prev,
      studies: prev.studies.filter((s) => s.id !== id),
    }));
  }

  function handleCopyReport() {
    navigator.clipboard?.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  function handleExport() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ministry-backup-${selectedMonth}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        setState({
          settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
          logs: Array.isArray(parsed.logs) ? parsed.logs : [],
          studies: Array.isArray(parsed.studies) ? parsed.studies : [],
        });
      } catch {
        alert("Invalid backup JSON.");
      }
    };
    reader.readAsText(file);
  }

  function updateSetting(key, value) {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, [key]: value },
    }));
  }

  const goalMinutes = Number(state.settings.goalHours || 0) * 60;
  const goalPct = goalMinutes > 0 ? Math.min(100, Math.round((totalMinutes / goalMinutes) * 100)) : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 pb-24">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-xl items-center justify-between px-4 py-3">
          <div>
            <h1 className="text-lg font-semibold">{t.appTitle}</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {state.settings.name} • {state.settings.role}
            </p>
          </div>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </header>

      <main className="mx-auto max-w-xl space-y-4 px-4 pt-4">
        {state.settings.reminderEnabled && daysLeftInMonth !== null && daysLeftInMonth <= state.settings.reminderDaysBefore && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
            {t.reminder}: {daysLeftInMonth} day(s) left in {selectedMonth}.
          </div>
        )}

        {tab === "home" && (
          <>
            <section className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">{t.totalHours}</p>
                <p className="mt-1 text-xl font-bold">{formatDuration(totalMinutes)}</p>
                {goalMinutes > 0 && (
                  <p className="mt-1 text-[11px] text-sky-600 dark:text-sky-400">
                    {goalPct}% of {state.settings.goalHours}h
                  </p>
                )}
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">{t.bibleStudies}</p>
                <p className="mt-1 text-xl font-bold">{activeStudiesCount}</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-900">
                <p className="text-xs text-slate-500">{t.placements}</p>
                <p className="mt-1 text-xl font-bold">{totalPlacements}</p>
              </div>
            </section>

            <form
              onSubmit={handleManualSubmit}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="font-semibold">{t.manualLog}</h2>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs">
                  {t.date}
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
                  />
                </label>
                <label className="text-xs">
                  {t.minutes}
                  <input
                    type="number"
                    min="1"
                    value={logMinutes}
                    onChange={(e) => setLogMinutes(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs">
                  {t.serviceType}
                  <select
                    value={logType}
                    onChange={(e) => setLogType(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="House-to-House">House-to-House</option>
                    <option value="Return Visit">Return Visit</option>
                    <option value="Bible Study">Bible Study</option>
                    <option value="Public Witnessing">Public Witnessing</option>
                    <option value="Informal">Informal</option>
                  </select>
                </label>
                <label className="text-xs">
                  {t.placements}
                  <input
                    type="number"
                    min="0"
                    value={logPlacements}
                    onChange={(e) => setLogPlacements(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
                  />
                </label>
              </div>
              <input
                type="text"
                placeholder="Notes (optional)"
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-medium text-white hover:bg-sky-700"
              >
                {t.save}
              </button>
            </form>

            <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold">{selectedMonth} Logs</h2>
              {monthLogs.length === 0 ? (
                <p className="text-sm text-slate-500">{t.noLogs}</p>
              ) : (
                <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                  {monthLogs.map((l) => (
                    <li key={l.id} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-medium">
                          {formatDisplayDate(l.date, state.settings.dateFormat)} • {l.type}
                        </p>
                        {l.notes && <p className="text-xs text-slate-500">{l.notes}</p>}
                      </div>
                      <span className="font-semibold text-sky-600 dark:text-sky-400">
                        {formatDuration(l.minutes)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}

        {tab === "timer" && (
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="font-mono text-5xl font-bold tracking-tight">{formatClock(elapsedSec)}</p>
            <select
              value={timerType}
              onChange={(e) => setTimerType(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="House-to-House">House-to-House</option>
              <option value="Return Visit">Return Visit</option>
              <option value="Bible Study">Bible Study</option>
              <option value="Public Witnessing">Public Witnessing</option>
              <option value="Informal">Informal</option>
            </select>
            <input
              type="text"
              placeholder="Session notes (optional)"
              value={timerNotes}
              onChange={(e) => setTimerNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 text-sm dark:border-slate-700"
            />
            <div className="flex flex-wrap justify-center gap-2">
              <button
                onClick={() => setRunning((r) => !r)}
                className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-medium text-white"
              >
                {running ? t.pauseTimer : t.startTimer}
              </button>
              <button
                onClick={handleSaveTimer}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white"
              >
                {t.saveSession}
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setElapsedSec(0);
                }}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm dark:border-slate-700"
              >
                {t.resetTimer}
              </button>
            </div>
          </section>
        )}

        {tab === "studies" && (
          <>
            <form
              onSubmit={handleAddStudy}
                            className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="font-semibold">{t.addStudy}</h2>
              <input
                type="text"
                required
                placeholder={t.name}
                value={studyName}
                onChange={(e) => setStudyName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder={t.area}
                  value={studyArea}
                  onChange={(e) => setStudyArea(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
                />
                <input
                  type="text"
                  placeholder={t.publication}
                  value={studyPub}
                  onChange={(e) => setStudyPub(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
                />
              </div>
              <input
                type="text"
                placeholder={t.contact}
                value={studyContact}
                onChange={(e) => setStudyContact(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
              <input
                type="text"
                placeholder="Lesson / Notes"
                value={studyNotes}
                onChange={(e) => setStudyNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
              <button
                type="submit"
                className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-medium text-white"
              >
                {t.save}
              </button>
            </form>

            <section className="space-y-2">
              {state.studies.length === 0 ? (
                <p className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  {t.noStudies}
                </p>
              ) : (
                state.studies.map((s) => (
                  <div
                    key={s.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold">{s.name}</p>
                        <p className="text-xs text-slate-500">
                          {[s.area, s.publication].filter(Boolean).join(" • ")}
                        </p>
                        {s.notes && <p className="mt-1 text-sm">{s.notes}</p>}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => toggleStudyActive(s.id)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
                            s.active !== false
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
                              : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {s.active !== false ? "Active" : "Paused"}
                        </button>
                        <button
                          onClick={() => deleteStudy(s.id)}
                          className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-medium text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                        >
                          Del
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </section>
          </>
        )}

        {tab === "report" && (
          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-semibold">{t.report}</h2>
            <pre className="whitespace-pre-wrap rounded-xl bg-slate-100 p-4 text-sm dark:bg-slate-800">
              {reportText}
            </pre>
            <button
              onClick={handleCopyReport}
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-medium text-white"
            >
              {copied ? t.copied : t.copyReport}
            </button>
          </section>
        )}

        {tab === "settings" && (
          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-semibold">{t.settings}</h2>

            <label className="block text-xs">
              Name
              <input
                type="text"
                value={state.settings.name}
                onChange={(e) => updateSetting("name", e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs">
                {t.role}
                <select
                  value={state.settings.role}
                  onChange={(e) => updateSetting("role", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="Publisher">Publisher</option>
                  <option value="Auxiliary Pioneer">Auxiliary Pioneer</option>
                  <option value="Regular Pioneer">Regular Pioneer</option>
                </select>
              </label>

              <label className="text-xs">
                {t.goalHours}
                <input
                  type="number"
                  min="0"
                  value={state.settings.goalHours}
                  onChange={(e) => updateSetting("goalHours", Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs">
                {t.theme}
                <select
                  value={state.settings.theme}
                  onChange={(e) => updateSetting("theme", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="system">{t.system}</option>
                  <option value="light">{t.light}</option>
                  <option value="dark">{t.dark}</option>
                </select>
              </label>

              <label className="text-xs">
                {t.language}
                <select
                  value={state.settings.language}
                  onChange={(e) => updateSetting("language", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="tl">Tagalog</option>
                  <option value="en">English</option>
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs">
                {t.dateFormat}
                <select
                  value={state.settings.dateFormat}
                  onChange={(e) => updateSetting("dateFormat", e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                </select>
              </label>

              <label className="text-xs">
                {t.daysBefore}
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={state.settings.reminderDaysBefore}
                  onChange={(e) => updateSetting("reminderDaysBefore", Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
                />
              </label>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={state.settings.reminderEnabled}
                onChange={(e) => updateSetting("reminderEnabled", e.target.checked)}
              />
              {t.reminder}
            </label>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                onClick={handleExport}
                className="rounded-xl bg-slate-800 px-4 py-2 text-sm text-white dark:bg-slate-700"
              >
                {t.exportJson}
              </button>
              <label className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm dark:border-slate-700">
                {t.importJson}
                <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
              </label>
              <button
                onClick={() => {
                  if (confirm("Reset all logs, studies, and settings?")) {
                    setState(DEFAULT_STATE);
                  }
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-sm text-white"
              >
                {t.resetAll}
              </button>
            </div>
          </section>
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto grid max-w-xl grid-cols-5 text-center text-xs">
          {[
            ["home", t.home],
            ["timer", t.timer],
            ["studies", t.studies],
            ["report", t.report],
            ["settings", t.settings],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`py-3 font-medium ${
                tab === key ? "text-sky-600 dark:text-sky-400" : "text-slate-500"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

