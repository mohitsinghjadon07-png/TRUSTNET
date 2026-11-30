import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Activity, AlertOctagon, AlertTriangle, ArrowDownToLine, CheckCircle2, ChevronRight, CircleHelp, Clock3, FileUp, Fingerprint, Globe2, LockKeyhole, RefreshCw, Shield, ShieldAlert, Terminal, UploadCloud, X } from "lucide-react";
import NetworkScene from "../three/NetworkScene.jsx";
import StatCard from "../components/StatCard.jsx";
import SeverityPill from "../components/SeverityPill.jsx";
import { parseCsv } from "../engine/parseCsv.js";
import { analyzeWithPython } from "../engine/pythonEngine.js";

const sampleUrl = `${import.meta.env.BASE_URL}sample-logins.csv`;

export default function Dashboard() {
  const [events, setEvents] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [busy, setBusy] = useState(false);
  const [engineState, setEngineState] = useState("Python engine idle");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [selected, setSelected] = useState(null);

  async function runAnalysis(rows) {
    setBusy(true); setError(""); setAnalysis(null); setEvents([]); setEngineState("Initializing Python runtime…");
    try {
      const result = await analyzeWithPython(rows);
      setEvents(rows); setAnalysis(result); setEngineState("Python analysis complete");
    } catch (err) {
      setError(`${err.message || "Analysis failed."} Check your connection and try again.`);
      setEngineState("Python engine unavailable");
    } finally { setBusy(false); }
  }

  async function loadSample() {
    try {
      const response = await fetch(sampleUrl);
      if (!response.ok) throw new Error("Sample dataset could not be loaded.");
      const rows = parseCsv(await response.text());
      await runAnalysis(rows);
    } catch (err) { setError(err.message); }
  }

  async function handleFile(file) {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) { setError("Please select a .csv file."); return; }
    try { await runAnalysis(parseCsv(await file.text())); }
    catch (err) { setError(err.message); }
  }

  const visibleEvents = useMemo(() => {
    if (!analysis) return [];
    return analysis.events.filter((event) => filter === "ALL" || event.severity === filter);
  }, [analysis, filter]);

  function exportFindings() {
    if (!analysis) return;
    const blob = new Blob([JSON.stringify(analysis, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = "trustnet-analysis.json"; anchor.click();
    URL.revokeObjectURL(url);
  }

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Shield size={20} /></div><div><b>TRUSTNET</b><small>LOGIN INTELLIGENCE</small></div></div>
      <div className="side-label">WORKSPACE</div>
      <div className="nav-item active"><Activity size={17}/> Overview <span className="nav-dot" /></div>
      <div className="nav-item muted"><Fingerprint size={17}/> Identity signals</div>
      <div className="nav-item muted"><Globe2 size={17}/> Source analysis</div>
      <div className="nav-item muted"><Terminal size={17}/> Detection rules</div>
      <div className="sidebar-bottom"><div className="secure-badge"><span className="pulse-dot" /><div><b>LOCAL ANALYSIS</b><small>Data stays in this browser</small></div></div><small className="version">TRUSTNET / BUILD 1.0.0</small></div>
    </aside>

    <section className="main-area">
      <header className="topbar"><div className="breadcrumb">Security / <b>Overview</b></div><div className="top-actions"><span className="system-status"><i /> SYSTEM READY</span><div className="avatar">TN</div></div></header>
      <div className="content">
        <motion.div className="page-heading" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div><div className="eyebrow"><span /> THREAT MONITORING / AUTHENTICATION</div><h1>Login intelligence<span>.</span></h1><p>Identify anomalous authentication patterns across your event logs.</p></div>
          <button className="button secondary" onClick={loadSample} disabled={busy}><RefreshCw size={15}/> Load demo data</button>
        </motion.div>

        {error && <div className="error-banner"><AlertTriangle size={17}/><span>{error}</span><button onClick={() => setError("")} aria-label="Dismiss error"><X size={16}/></button></div>}

        <section className="hero-grid">
          <div className="hero-panel">
            <div className="panel-kicker"><span className="live-dot" /> NETWORK OVERVIEW <span className="panel-kicker-right">3D ACTIVITY MAP</span></div>
            <div className="network-canvas"><NetworkScene /><div className="scene-caption"><span>●</span> Interactive signal topology <small>Drag to rotate · Scroll to zoom</small></div></div>
            <div className="network-legend"><span><i className="legend-cyan"/> Account node</span><span><i className="legend-purple"/> Activity link</span><span><i className="legend-red"/> Elevated signal</span></div>
          </div>
          <div className="ingest-panel">
            <div className="panel-kicker">EVENT INGESTION <UploadCloud size={15}/></div>
            <div className="upload-icon"><FileUp size={23}/></div>
            <h2>Analyze login events</h2>
            <p>Import a sanitized CSV log to run the Python detection engine directly in your browser.</p>
            <label className="button primary upload-button"><UploadCloud size={16}/> Choose CSV<input type="file" accept=".csv,text/csv" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; handleFile(file); }}/></label>
            <button className="text-button" onClick={loadSample}>Use sample dataset <ChevronRight size={14}/></button>
            <div className="engine-status"><span className={busy ? "status-spinner" : "status-check"}>{busy ? "" : "✓"}</span><span>{busy ? "Running analysis…" : engineState}</span></div>
            {busy && <div className="progress-track"><motion.div className="progress-bar" initial={{ width: "4%" }} animate={{ width: "90%" }} transition={{ duration: 8, ease: "linear" }}/></div>}
            <div className="privacy-note"><LockKeyhole size={13}/> No log data is sent to a TrustNet server.</div>
          </div>
        </section>

        <div className="section-title"><div><span className="eyebrow">SIGNAL SUMMARY</span><h2>Detection overview</h2></div><span className="updated-label">{analysis ? `${analysis.summary.total} EVENTS ANALYZED` : "AWAITING DATA"}</span></div>
        <section className="stats-grid">
          <StatCard label="Events analyzed" value={analysis?.summary.total ?? "—"} detail="Valid login records" icon={Activity} tone="cyan" delay={0.02}/>
          <StatCard label="Suspicious events" value={analysis?.summary.suspicious ?? "—"} detail="Risk score ≥ 25" icon={ShieldAlert} tone="red" delay={0.08}/>
          <StatCard label="Failed logins" value={analysis?.summary.failed ?? "—"} detail="Unsuccessful attempts" icon={AlertOctagon} tone="amber" delay={0.14}/>
          <StatCard label="Critical signals" value={analysis?.summary.critical ?? "—"} detail="Risk score ≥ 75" icon={AlertTriangle} tone="purple" delay={0.2}/>
        </section>

        <section className="results-panel">
          <div className="results-header"><div><span className="eyebrow">INVESTIGATION QUEUE</span><h2>Authentication events</h2></div><button className="button secondary small" onClick={exportFindings} disabled={!analysis}><ArrowDownToLine size={14}/> Export report</button></div>
          <div className="table-toolbar"><div className="filter-group">{["ALL","CRITICAL","HIGH","MEDIUM","LOW"].map((item) => <button key={item} className={filter === item ? "filter active" : "filter"} onClick={() => setFilter(item)}>{item}</button>)}</div><span className="record-count">{visibleEvents.length} RECORDS</span></div>
          <div className="table-wrap"><table><thead><tr><th>ACCOUNT / TIME</th><th>SOURCE IP</th><th>RESULT</th><th>RISK</th><th>SEVERITY</th><th></th></tr></thead><tbody>
            {visibleEvents.map((event) => <tr key={event.id} onClick={() => setSelected(event)} className="clickable-row">
              <td><b>{event.username}</b><small>{event.timestamp}</small></td><td className="mono">{event.source_ip}</td><td><span className={event.success ? "result success" : "result failed"}>{event.success ? "SUCCESS" : "FAILED"}</span></td><td><div className="risk-cell"><span className="risk-track"><i style={{ width: `${event.score}%` }}/></span><b>{event.score}</b></div></td><td><SeverityPill severity={event.severity}/></td><td><ChevronRight size={15} className="row-chevron"/></td>
            </tr>)}
            {!visibleEvents.length && <tr><td colSpan="6" className="empty-state"><CircleHelp size={20}/><b>{analysis ? "No events match this filter" : "No login data analyzed yet"}</b><span>{analysis ? "Choose another severity filter." : "Load the demo dataset or import a CSV to begin."}</span></td></tr>}
          </tbody></table></div>
          <div className="table-footer"><span>Showing {visibleEvents.length} of {analysis?.summary.total ?? 0} events</span><span><i/> Python-powered analysis</span></div>
        </section>

        <footer className="footer"><span>TRUSTNET © 2026 · SECURITY ANALYTICS PROTOTYPE</span><span>BUILT FOR DEFENSIVE SECURITY RESEARCH</span></footer>
      </div>
    </section>

    {selected && <div className="modal-backdrop" onClick={() => setSelected(null)}><motion.div className="detail-modal" initial={{ opacity: 0, y: 16, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} onClick={(event) => event.stopPropagation()}>
      <div className="modal-head"><div><span className="eyebrow">EVENT DETAILS</span><h2>{selected.username}</h2></div><button className="icon-button" onClick={() => setSelected(null)}><X size={18}/></button></div>
      <div className="modal-score"><div><small>RISK SCORE</small><strong>{selected.score}<em>/100</em></strong></div><SeverityPill severity={selected.severity}/></div>
      <div className="detail-list"><div><span>Timestamp</span><b>{selected.timestamp}</b></div><div><span>Source IP</span><b>{selected.source_ip}</b></div><div><span>Country label</span><b>{selected.country}</b></div><div><span>Device ID</span><b>{selected.device_id}</b></div><div><span>Client</span><b>{selected.user_agent}</b></div><div><span>Login result</span><b>{selected.success ? "Successful" : "Failed"}</b></div></div>
      <h3>Detection rationale</h3>{selected.reasons.length ? <ul className="reason-list">{selected.reasons.map((reason) => <li key={reason}><AlertTriangle size={14}/>{reason}</li>)}</ul> : <p className="no-reasons"><CheckCircle2 size={15}/> No configured rule was triggered for this event.</p>}
      <p className="disclaimer"><CircleHelp size={13}/> Heuristic signal only. Validate against trusted identity-provider records before taking action.</p>
    </motion.div></div>}
  </main>;
}
