import { useState, useMemo, useEffect, useCallback } from "react";
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid
} from "recharts";

// ═══════════════════════════════════════════════════════
// SUPABASE CONFIG
// ═══════════════════════════════════════════════════════
const SB_URL = "https://yoroysymhpmglcnwzhtr.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlvcm95c3ltaHBtZ2xjbnd6aHRyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI4MjQxOTEsImV4cCI6MjA3ODQwMDE5MX0.T7wNDQyVrsgtmUX3n6Vuja__m_JuHBL1kKtjCZ5Iy3c";
const hdrs = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json" };

async function sbGet(path) {
  const r = await fetch(`${SB_URL}/rest/v1/${path}`, { headers: hdrs });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}
async function sbPost(table, data) {
  const r = await fetch(`${SB_URL}/rest/v1/${table}`, {
    method: "POST", headers: { ...hdrs, Prefer: "return=representation" },
    body: JSON.stringify(data),
  });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

// ═══════════════════════════════════════════════════════
// BRAND — flat palette, no gradients
// ═══════════════════════════════════════════════════════
const C = {
  bg: "#11171A",
  surface: "#1B252B",
  card: "#212E36",
  border: "#2D3D47",
  navy: "#253A4A",
  teal: "#6AC0CA",
  cream: "#F7F1E7",
  terra: "#B56F59",
  gold: "#D8B26E",
  olive: "#6C835B",
  muted: "#8A9BA6",
  dim: "#5A6B75",
};
const font = "'Source Sans 3', sans-serif";
const mono = "'JetBrains Mono', monospace";

const diagColor = d => d === "SAM" ? C.terra : d === "MAM" ? C.gold : d === "Stunted" ? "#7B9DBF" : C.olive;
const rvColor = s => s === "pending" ? C.gold : s === "confirmed" ? C.teal : C.dim;
const rvLabel = s => s === "pending" ? "Pending Review" : s === "confirmed" ? "Confirmed" : s;

function getDangerSigns(a) {
  const s = [];
  if (a.edema_physical_test) s.push("edema");
  if (a.has_low_appetite) s.push("low appetite");
  if (a.is_lethargic) s.push("lethargy");
  if (a.has_dehydration) s.push("dehydration");
  if (a.has_fever) s.push("fever");
  if (a.has_diarrhea) s.push("diarrhea");
  if (a.has_vomiting) s.push("vomiting");
  if (a.has_rapid_breathing) s.push("rapid breathing");
  if (a.has_skin_infections) s.push("skin infections");
  if (a.has_severe_illness) s.push("severe illness");
  return s;
}
function ageStr(m) { if (!m) return "—"; const y = Math.floor(m / 12); return y > 0 ? `${y}y ${m % 12}m` : `${m}m`; }
function getReviewStatus(a) {
  if (!a.assessment_reviews || a.assessment_reviews.length === 0) return "pending";
  return a.assessment_reviews.sort((x, y) => new Date(y.created_at) - new Date(x.created_at))[0].status || "confirmed";
}
function getLatestReview(a) {
  if (!a.assessment_reviews || a.assessment_reviews.length === 0) return null;
  return a.assessment_reviews.sort((x, y) => new Date(y.created_at) - new Date(x.created_at))[0];
}

// ═══════════════════════════════════════════════════════
// UI COMPONENTS — flat, no gradients
// ═══════════════════════════════════════════════════════

function DiagBadge({ diagnosis, size = "sm" }) {
  if (!diagnosis) return null;
  return (
    <span style={{
      display: "inline-block", padding: size === "lg" ? "5px 14px" : "3px 10px", borderRadius: 6,
      fontSize: size === "lg" ? 13 : 11, fontWeight: 700, color: diagColor(diagnosis),
      background: `${diagColor(diagnosis)}20`, letterSpacing: 0.4, fontFamily: mono,
    }}>{diagnosis}</span>
  );
}

function StatusPill({ status }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", gap: 5,
      padding: "3px 10px", borderRadius: 20, fontSize: 10,
      fontWeight: 600, color: rvColor(status), background: `${rvColor(status)}15`,
      letterSpacing: 0.5, textTransform: "uppercase", fontFamily: font,
    }}>
      <span style={{ width: 6, height: 6, borderRadius: "50%", background: rvColor(status) }} />
      {rvLabel(status)}
    </span>
  );
}

function Btn({ children, onClick, variant = "primary", disabled = false, style: sx = {} }) {
  const base = { padding: "10px 20px", borderRadius: 8, fontSize: 13, fontWeight: 600, fontFamily: font, cursor: disabled ? "not-allowed" : "pointer", border: "none", opacity: disabled ? 0.4 : 1, ...sx };
  const v = variant === "primary" ? { ...base, background: C.teal, color: C.bg }
    : variant === "danger" ? { ...base, background: C.terra, color: C.cream }
    : { ...base, background: "transparent", color: C.teal, border: `1px solid ${C.border}` };
  return <button style={v} onClick={disabled ? undefined : onClick}>{children}</button>;
}

function Card({ children, style: sx = {} }) {
  return <div style={{ background: C.card, borderRadius: 12, border: `1px solid ${C.border}`, ...sx }}>{children}</div>;
}

function SectionHead({ children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, marginTop: 4 }}>
      <h2 style={{ fontSize: 12, fontWeight: 700, color: C.muted, letterSpacing: 1.5, textTransform: "uppercase", fontFamily: font, margin: 0 }}>{children}</h2>
      <div style={{ flex: 1, height: 1, background: C.border }} />
    </div>
  );
}

function StatCard({ label, value, sub, accent = C.teal }) {
  return (
    <div style={{ background: C.card, borderRadius: 12, padding: "18px 20px", flex: 1, minWidth: 150, borderLeft: `3px solid ${accent}` }}>
      <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1.2, textTransform: "uppercase", fontFamily: font, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: 32, fontWeight: 700, color: C.cream, fontFamily: font, lineHeight: 1.1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: C.dim, marginTop: 4, fontFamily: font }}>{sub}</div>}
    </div>
  );
}

function IntegrityGauge({ value }) {
  const r = 46, circ = 2 * Math.PI * r, offset = circ * (1 - value / 100);
  const col = value >= 90 ? C.olive : value >= 70 ? C.gold : C.terra;
  return (
    <svg width={110} height={110} viewBox="0 0 110 110">
      <circle cx={55} cy={55} r={r} fill="none" stroke={C.border} strokeWidth={8} />
      <circle cx={55} cy={55} r={r} fill="none" stroke={col} strokeWidth={8}
        strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
        transform="rotate(-90 55 55)" />
      <text x={55} y={50} textAnchor="middle" fill={C.cream} fontSize={22} fontWeight={700} fontFamily={font}>{value}%</text>
      <text x={55} y={68} textAnchor="middle" fill={C.dim} fontSize={9} fontFamily={font}>COMPLETE</text>
    </svg>
  );
}

function Spinner() { return <div style={{ textAlign: "center", padding: 60, color: C.teal, fontSize: 14 }}>Loading...</div>; }
function ErrorBanner({ msg }) { return <div style={{ margin: "12px 24px", padding: "10px 16px", borderRadius: 8, background: `${C.terra}15`, border: `1px solid ${C.terra}40`, fontSize: 12, color: C.terra }}>⚠ {msg}</div>; }

// ═══════════════════════════════════════════════════════
// LOGIN
// ═══════════════════════════════════════════════════════

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true); setError("");
    try {
      const users = await sbGet(`users?email=eq.${encodeURIComponent(email.trim())}&is_active=eq.true&select=*,clinics!users_clinic_id_fkey(*)`);
      if (users.length > 0) onLogin(users[0]);
      else setError("No account found. Check the email or run seed-data.sql first.");
    } catch (e) {
      setError(`Connection error: ${e.message}. Ensure seed data is loaded and RLS allows reads.`);
    }
    setLoading(false);
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: C.bg, fontFamily: font, padding: 20 }}>
      <link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
      <div style={{ width: "100%", maxWidth: 380, padding: 36, borderRadius: 16, background: C.surface, border: `1px solid ${C.border}` }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, margin: "0 auto 14px", background: C.navy, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 20, fontWeight: 700, color: C.teal }}>B</div>
          <div style={{ fontSize: 20, fontWeight: 700, color: C.cream, marginBottom: 4 }}>Supervisor Dashboard</div>
          <div style={{ fontSize: 13, color: C.dim }}>Barakat Strategies</div>
        </div>
        <div style={{ marginBottom: 14 }}>
          <label style={{ display: "block", fontSize: 11, color: C.muted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Email</label>
          <input value={email} onChange={e => { setEmail(e.target.value); setError(""); }} placeholder="you@barakat.org"
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            style={{ width: "100%", padding: "11px 14px", borderRadius: 8, fontSize: 14, background: C.bg, border: `1px solid ${C.border}`, color: C.cream, fontFamily: font, outline: "none", boxSizing: "border-box" }} />
        </div>
        <div style={{ marginBottom: 18 }}>
          <label style={{ display: "block", fontSize: 11, color: C.muted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 }}>Password</label>
          <input value={pass} onChange={e => setPass(e.target.value)} type="password" placeholder="••••••••"
            onKeyDown={e => e.key === "Enter" && handleLogin()}
            style={{ width: "100%", padding: "11px 14px", borderRadius: 8, fontSize: 14, background: C.bg, border: `1px solid ${C.border}`, color: C.cream, fontFamily: font, outline: "none", boxSizing: "border-box" }} />
        </div>
        {error && <div style={{ fontSize: 12, color: C.terra, marginBottom: 12, lineHeight: 1.4 }}>{error}</div>}
        <Btn onClick={handleLogin} disabled={loading} style={{ width: "100%", padding: "12px 20px", fontSize: 14 }}>
          {loading ? "Connecting..." : "Sign In"}
        </Btn>
        <div style={{ marginTop: 18, padding: 12, borderRadius: 8, background: C.bg, border: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 11, color: C.dim, lineHeight: 1.6 }}>
            <strong style={{ color: C.muted }}>Demo logins:</strong><br />
            ali@barakat.org <span style={{ color: C.dim }}>— doctor</span><br />
            molly@barakat.org <span style={{ color: C.dim }}>— doctor</span><br />
            test@barakat.org <span style={{ color: C.dim }}>— supervisor</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// DATA HOOK
// ═══════════════════════════════════════════════════════

function useData(user) {
  const [data, setData] = useState({ assessments: [], users: [], loading: true, error: null });
  const load = useCallback(async () => {
    setData(d => ({ ...d, loading: true, error: null }));
    try {
      let clinicIds = [];
      if (user.role === "supervisor") {
        const clinics = await sbGet(`clinics?supervisor_id=eq.${user.user_id}&select=clinic_id`);
        clinicIds = clinics.map(c => c.clinic_id);
        if (user.clinic_id && !clinicIds.includes(user.clinic_id)) clinicIds.push(user.clinic_id);
      } else {
        clinicIds = [user.clinic_id];
      }
      if (clinicIds.length === 0) { setData({ assessments: [], users: [], loading: false, error: "No clinics assigned." }); return; }
      const ids = clinicIds.map(id => `"${id}"`).join(",");
      const assessments = await sbGet(`assessments?clinic_id=in.(${ids})&select=*,children!assessments_child_id_fkey(*),clinics!assessments_clinic_id_fkey(*),assessment_reviews!assessment_reviews_assessment_id_fkey(*),followups!followups_assessment_id_fkey(*)&order=created_at.desc`);
      const users = await sbGet(`users?clinic_id=in.(${ids})&select=user_id,full_name,role,clinic_id`);
      setData({ assessments, users, loading: false, error: null });
    } catch (e) {
      setData({ assessments: [], users: [], loading: false, error: `Load failed: ${e.message}. Run seed SQL and check RLS.` });
    }
  }, [user]);
  useEffect(() => { load(); }, [load]);
  return { ...data, reload: load };
}

// ═══════════════════════════════════════════════════════
// DOCTOR VIEW
// ═══════════════════════════════════════════════════════

function DoctorView({ user, assessments, allUsers, onReload }) {
  const [filter, setFilter] = useState("pending");
  const [selId, setSelId] = useState(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const filtered = useMemo(() => filter === "all" ? assessments : assessments.filter(a => getReviewStatus(a) === filter), [assessments, filter]);
  const sel = selId ? assessments.find(a => a.assessment_id === selId) : null;
  const pendingN = assessments.filter(a => getReviewStatus(a) === "pending").length;
  const confirmedN = assessments.filter(a => getReviewStatus(a) === "confirmed").length;

  const open = a => { setSelId(a.assessment_id); setNotes(getLatestReview(a)?.notes || ""); setMsg(""); };

  const confirm = async () => {
    setSaving(true); setMsg("");
    try {
      await sbPost("assessment_reviews", { review_id: crypto.randomUUID(), assessment_id: selId, reviewer_id: user.user_id, status: "confirmed", notes, created_at: new Date().toISOString() });
      setMsg("Saved."); onReload();
    } catch (e) { setMsg(`Error: ${e.message}`); }
    setSaving(false);
  };

  const addFollowUp = async () => {
    if (!sel) return; setSaving(true);
    try {
      await sbPost("followups", { followup_id: crypto.randomUUID(), child_id: sel.child_id, assessment_id: sel.assessment_id, case_id: sel.case_id, scheduled_date: new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0], scheduled_by: user.user_id, followup_type: "clinical_review", missed: false, notes: "Follow-up scheduled", created_at: new Date().toISOString() });
      setMsg("Follow-up added."); onReload();
    } catch (e) { setMsg(`Error: ${e.message}`); }
    setSaving(false);
  };

  const filters = [
    { key: "pending", label: "Pending", n: pendingN },
    { key: "confirmed", label: "Confirmed", n: confirmedN },
    { key: "all", label: "All", n: assessments.length },
  ];

  return (
    <div style={{ display: "flex", minHeight: "calc(100vh - 56px)" }}>
      {/* List */}
      <div style={{ width: sel ? 370 : "100%", maxWidth: sel ? 370 : 560, borderRight: sel ? `1px solid ${C.border}` : "none", display: "flex", flexDirection: "column", flexShrink: 0, margin: sel ? 0 : "0 auto" }}>
        <div style={{ display: "flex", gap: 10, padding: "18px 20px", flexWrap: "wrap" }}>
          <div style={{ padding: "10px 16px", borderRadius: 10, background: C.card, borderLeft: `3px solid ${C.gold}`, flex: 1, minWidth: 110 }}>
            <div style={{ fontSize: 10, color: C.gold, letterSpacing: 1, textTransform: "uppercase" }}>Pending</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: C.cream }}>{pendingN}</div>
          </div>
          <div style={{ padding: "10px 16px", borderRadius: 10, background: C.card, borderLeft: `3px solid ${C.olive}`, flex: 1, minWidth: 110 }}>
            <div style={{ fontSize: 10, color: C.olive, letterSpacing: 1, textTransform: "uppercase" }}>Confirmed</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: C.cream }}>{confirmedN}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 4, padding: "0 20px 12px", flexWrap: "wrap" }}>
          {filters.map(f => (
            <button key={f.key} onClick={() => { setFilter(f.key); setSelId(null); }}
              style={{ padding: "5px 11px", borderRadius: 6, fontSize: 11, fontWeight: 600, fontFamily: font, cursor: "pointer", border: "none", background: filter === f.key ? `${C.teal}20` : "transparent", color: filter === f.key ? C.teal : C.dim }}>
              {f.label} ({f.n})
            </button>
          ))}
        </div>
        <div style={{ flex: 1, overflowY: "auto", padding: "0 20px 20px" }}>
          {filtered.length === 0 && <div style={{ textAlign: "center", padding: 40, color: C.dim, fontSize: 13 }}>No cases.</div>}
          {filtered.map(a => {
            const ch = a.children; const signs = getDangerSigns(a); const st = getReviewStatus(a);
            return (
              <div key={a.assessment_id} onClick={() => open(a)} style={{
                padding: "12px 14px", borderRadius: 10, marginBottom: 6, cursor: "pointer",
                background: selId === a.assessment_id ? `${C.teal}10` : C.surface,
                border: `1px solid ${selId === a.assessment_id ? C.teal + "40" : C.border}`,
              }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 5 }}>
                  <div>
                    <span style={{ fontSize: 14, fontWeight: 600, color: C.cream }}>{ch?.first_name} {ch?.father_name?.charAt(0)}.</span>
                    <span style={{ fontSize: 12, color: C.dim, marginLeft: 8 }}>{ageStr(a.age_months)} · {ch?.sex === "female" ? "F" : "M"}</span>
                  </div>
                  <DiagBadge diagnosis={a.nutrition_status} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, color: C.dim, fontFamily: mono }}>{a.assessment_date}</span>
                  <StatusPill status={st} />
                </div>
                {signs.length > 0 && (
                  <div style={{ marginTop: 5, display: "flex", gap: 4, flexWrap: "wrap" }}>
                    {signs.map(s => <span key={s} style={{ fontSize: 10, padding: "2px 6px", borderRadius: 4, background: `${C.terra}18`, color: C.terra, fontWeight: 600 }}>⚠ {s}</span>)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Detail */}
      {sel && (() => {
        const ch = sel.children; const signs = getDangerSigns(sel); const rev = getLatestReview(sel); const st = getReviewStatus(sel); const fups = sel.followups || [];
        return (
          <div style={{ flex: 1, overflowY: "auto", padding: "22px 28px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 22 }}>
              <div>
                <div style={{ fontSize: 11, color: C.teal, fontFamily: mono, marginBottom: 3 }}>{sel.assessment_date}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: C.cream }}>{ch?.first_name} {ch?.father_name}</div>
                <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>{ageStr(sel.age_months)} · {ch?.sex === "female" ? "Female" : "Male"} · {sel.clinics?.name || "—"}</div>
                {ch?.caregiver_name && <div style={{ fontSize: 12, color: C.dim, marginTop: 3 }}>Caregiver: {ch.caregiver_name} {ch.caregiver_phone ? `· ${ch.caregiver_phone}` : ""}</div>}
              </div>
              <button onClick={() => setSelId(null)} style={{ background: "none", border: "none", color: C.dim, fontSize: 20, cursor: "pointer" }}>✕</button>
            </div>

            <Card style={{ padding: 18, marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Biometrics</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(90px, 1fr))", gap: 10 }}>
                {[
                  { l: "MUAC", v: sel.manual_muac_cm ? `${sel.manual_muac_cm}cm` : "—", w: sel.manual_muac_cm && sel.manual_muac_cm < 11.5 },
                  { l: "Weight", v: sel.weight_kg ? `${sel.weight_kg}kg` : "—" },
                  { l: "Height", v: sel.height_cm ? `${sel.height_cm}cm` : "—" },
                  { l: "Age", v: ageStr(sel.age_months) },
                ].map(b => (
                  <div key={b.l} style={{ padding: "8px 10px", borderRadius: 8, background: C.surface }}>
                    <div style={{ fontSize: 10, color: C.dim }}>{b.l}</div>
                    <div style={{ fontSize: 18, fontWeight: 700, color: b.w ? C.terra : C.cream, fontFamily: mono }}>{b.v}</div>
                  </div>
                ))}
              </div>
              {sel.has_stunting && <div style={{ marginTop: 8, fontSize: 12, color: "#7B9DBF", fontWeight: 600 }}>Stunting detected</div>}
              {sel.temperature_celsius && <div style={{ marginTop: 6, fontSize: 12, color: C.muted }}>Temp: <span style={{ color: sel.temperature_celsius >= 38 ? C.terra : C.cream, fontWeight: 600 }}>{sel.temperature_celsius}°C</span></div>}
            </Card>

            {signs.length > 0 && (
              <Card style={{ padding: 14, marginBottom: 16, borderColor: `${C.terra}40` }}>
                <div style={{ fontSize: 11, color: C.terra, letterSpacing: 1, textTransform: "uppercase", marginBottom: 8, fontWeight: 700 }}>⚠ Danger Signs</div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {signs.map(s => <span key={s} style={{ padding: "5px 10px", borderRadius: 6, fontSize: 12, fontWeight: 600, background: `${C.terra}12`, color: C.terra, textTransform: "capitalize" }}>{s}</span>)}
                </div>
              </Card>
            )}

            <Card style={{ padding: 18, marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 12 }}>Diagnosis</div>
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
                <div><div style={{ fontSize: 10, color: C.dim, marginBottom: 3 }}>CHW</div><DiagBadge diagnosis={sel.nutrition_status} size="lg" />{sel.sam_type && <span style={{ marginLeft: 6, fontSize: 11, color: C.dim }}>({sel.sam_type})</span>}</div>
                <div style={{ fontSize: 16, color: C.dim }}>→</div>
                <div><div style={{ fontSize: 10, color: C.dim, marginBottom: 3 }}>Doctor</div>{rev ? <StatusPill status={rev.status} /> : <span style={{ fontSize: 12, color: C.gold, fontStyle: "italic" }}>Awaiting review</span>}</div>
              </div>
              {sel.treatment_recommendation && <div style={{ padding: 10, borderRadius: 8, background: C.surface, fontSize: 13, color: C.muted, marginBottom: 6 }}><span style={{ fontSize: 10, color: C.dim, display: "block", marginBottom: 3 }}>CHW recommendation:</span>{sel.treatment_recommendation}</div>}
              {sel.notes && <div style={{ fontSize: 12, color: C.dim }}>Notes: {sel.notes}</div>}
            </Card>

            <Card style={{ padding: 18, marginBottom: 16 }}>
              <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 }}>{st === "pending" ? "Your Review" : "Review"}</div>
              {rev && <div style={{ padding: 10, borderRadius: 8, background: C.surface, fontSize: 13, color: C.cream, marginBottom: 10, lineHeight: 1.5 }}><div style={{ fontSize: 10, color: C.dim, marginBottom: 3 }}>Reviewed {new Date(rev.created_at).toLocaleDateString()}</div>{rev.notes}</div>}
              {st === "pending" && (
                <>
                  <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Confirm diagnosis, note treatment plan..." rows={3}
                    style={{ width: "100%", padding: 10, borderRadius: 8, fontSize: 13, background: C.bg, border: `1px solid ${C.border}`, color: C.cream, fontFamily: font, outline: "none", resize: "vertical", boxSizing: "border-box" }} />
                  <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
                    <Btn onClick={confirm} disabled={saving || !notes.trim()}>{saving ? "Saving..." : "✓ Confirm Review"}</Btn>
                    {sel.nutrition_status === "SAM" && <Btn variant="danger" onClick={() => setNotes("URGENT: SAM confirmed. Immediate inpatient referral.")}>⚠ Emergency Referral</Btn>}
                  </div>
                </>
              )}
              {msg && <div style={{ marginTop: 8, fontSize: 12, color: msg.startsWith("Error") ? C.terra : C.olive }}>{msg}</div>}
            </Card>

            <Card style={{ padding: 18, marginBottom: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ fontSize: 11, color: C.muted, letterSpacing: 1, textTransform: "uppercase" }}>Follow-Ups</div>
                <Btn variant="ghost" onClick={addFollowUp} disabled={saving} style={{ padding: "4px 10px", fontSize: 11 }}>+ Add</Btn>
              </div>
              {fups.length === 0 ? <div style={{ fontSize: 12, color: C.dim, fontStyle: "italic" }}>None scheduled.</div> : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {fups.sort((a, b) => a.scheduled_date?.localeCompare(b.scheduled_date)).map(fu => (
                    <div key={fu.followup_id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, background: C.surface }}>
                      <div style={{ fontSize: 12, color: C.teal, fontFamily: mono, fontWeight: 600, minWidth: 85 }}>{fu.scheduled_date}</div>
                      <div style={{ fontSize: 12, color: C.muted, flex: 1 }}>{fu.notes || fu.followup_type?.replace("_", " ") || "—"}</div>
                      {fu.completed_date && <span style={{ fontSize: 10, color: C.olive }}>✓</span>}
                      {fu.missed && <span style={{ fontSize: 10, color: C.terra }}>✗</span>}
                    </div>
                  ))}
                </div>
              )}
              <div style={{ marginTop: 12, padding: 8, borderRadius: 8, background: C.surface, border: `1px dashed ${C.border}`, fontSize: 11, color: C.dim }}>
                WhatsApp reminders — coming soon
              </div>
            </Card>
          </div>
        );
      })()}
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// SUPERVISOR VIEW
// ═══════════════════════════════════════════════════════

function PieLabel({ cx, cy, midAngle, outerRadius, name, value }) {
  const R = Math.PI / 180, r = outerRadius + 18;
  return <text x={cx + r * Math.cos(-midAngle * R)} y={cy + r * Math.sin(-midAngle * R)} fill={C.cream} textAnchor={cx + r * Math.cos(-midAngle * R) > cx ? "start" : "end"} fontSize={11} fontFamily={font} dominantBaseline="central">{name} ({value})</text>;
}

function GpsMap({ assessments }) {
  const pts = assessments.filter(a => a.clinics?.latitude && a.clinics?.longitude);
  if (!pts.length) return <Card style={{ padding: 30, textAlign: "center", color: C.dim, fontSize: 13 }}>No GPS data.</Card>;
  const pad = 0.008, lats = pts.map(p => +p.clinics.latitude), lngs = pts.map(p => +p.clinics.longitude);
  const minLat = Math.min(...lats) - pad, maxLat = Math.max(...lats) + pad, minLng = Math.min(...lngs) - pad * 1.5, maxLng = Math.max(...lngs) + pad * 1.5;
  const w = 600, h = 260, rL = maxLat - minLat || .01, rN = maxLng - minLng || .01;
  const [hov, setHov] = useState(null);
  return (
    <Card style={{ overflow: "hidden" }}>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
        {[.25,.5,.75].map(f => <g key={f}><line x1={0} y1={h*f} x2={w} y2={h*f} stroke={C.border} opacity={0.4} /><line x1={w*f} y1={0} x2={w*f} y2={h} stroke={C.border} opacity={0.4} /></g>)}
        {pts.map((a, i) => {
          const x = ((+a.clinics.longitude - minLng) / rN) * w, y = h - ((+a.clinics.latitude - minLat) / rL) * h;
          return (<g key={i}>
            <circle cx={x} cy={y} r={5} fill={diagColor(a.nutrition_status)} stroke={C.cream} strokeWidth={1.5} style={{ cursor: "pointer" }} onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} />
            {hov === i && <g><rect x={x+10} y={y-18} width={150} height={22} rx={4} fill={C.bg} stroke={C.border} /><text x={x+16} y={y-4} fill={C.cream} fontSize={10} fontFamily={font}>{a.children?.first_name} — {a.nutrition_status}</text></g>}
          </g>);
        })}
      </svg>
      <div style={{ padding: "5px 12px 8px", fontSize: 10, color: C.dim, fontFamily: mono }}>Clinic GPS — color = diagnosis</div>
    </Card>
  );
}

function SupervisorView({ assessments, allUsers }) {
  const [search, setSearch] = useState(""); const [expId, setExpId] = useState(null);
  const total = assessments.length;
  const samN = assessments.filter(a => a.nutrition_status === "SAM").length;
  const mamN = assessments.filter(a => a.nutrition_status === "MAM").length;
  const healthyN = assessments.filter(a => a.nutrition_status === "Healthy").length;
  const stuntedN = assessments.filter(a => a.has_stunting).length;
  const pendingN = assessments.filter(a => getReviewStatus(a) === "pending").length;
  const complete = assessments.filter(a => a.manual_muac_cm && a.weight_kg && a.height_cm).length;
  const integ = total > 0 ? Math.round((complete / total) * 100) : 0;

  const diagData = [{ name: "Healthy", value: healthyN, color: C.olive }, { name: "MAM", value: mamN, color: C.gold }, { name: "SAM", value: samN, color: C.terra }].filter(d => d.value > 0);
  const stuntData = [{ name: "Stunted", value: stuntedN, color: "#7B9DBF" }, { name: "Not Stunted", value: total - stuntedN, color: C.teal }];

  const filtered = useMemo(() => {
    if (!search) return assessments;
    const q = search.toLowerCase();
    return assessments.filter(a => a.children?.first_name?.toLowerCase().includes(q) || a.nutrition_status?.toLowerCase().includes(q) || a.clinics?.name?.toLowerCase().includes(q) || getReviewStatus(a).includes(q));
  }, [assessments, search]);

  const weekly = useMemo(() => {
    const b = {};
    assessments.forEach(a => { const d = new Date(a.assessment_date || a.created_at); const ws = new Date(d); ws.setDate(d.getDate() - d.getDay()); const k = ws.toISOString().split("T")[0]; if (!b[k]) b[k] = { week: k, count: 0, sam: 0 }; b[k].count++; if (a.nutrition_status === "SAM") b[k].sam++; });
    return Object.values(b).sort((a, b) => a.week.localeCompare(b.week)).slice(-8);
  }, [assessments]);

  const docName = a => { if (!a.assessment_reviews?.length) return "—"; const u = allUsers.find(u => u.user_id === a.assessment_reviews[0].reviewer_id); return u?.full_name || "—"; };

  return (
    <div style={{ padding: "22px 28px 50px", maxWidth: 1260, margin: "0 auto" }}>
      <SectionHead>Live Counters</SectionHead>
      <div style={{ display: "flex", gap: 12, marginBottom: 10, flexWrap: "wrap" }}>
        <StatCard label="Total Screenings" value={total} sub="All children" />
        <StatCard label="SAM" value={samN} sub="Severe acute" accent={C.terra} />
        <StatCard label="Pending" value={pendingN} sub="Awaiting review" accent={C.gold} />
        <StatCard label="Data Complete" value={`${integ}%`} sub="MUAC+weight+height" accent={C.olive} />
      </div>

      {weekly.length > 1 && (
        <Card style={{ padding: "16px 16px 8px", marginBottom: 28 }}>
          <div style={{ fontSize: 11, color: C.dim, marginBottom: 8 }}>WEEKLY SCREENINGS & SAM</div>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={weekly} barSize={22}>
              <CartesianGrid strokeDasharray="3 3" stroke={`${C.border}`} vertical={false} />
              <XAxis dataKey="week" tick={{ fill: C.dim, fontSize: 10, fontFamily: mono }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: C.dim, fontSize: 10 }} axisLine={false} tickLine={false} width={26} />
              <Tooltip contentStyle={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.cream }} />
              <Bar dataKey="count" fill={C.teal} radius={[4, 4, 0, 0]} name="Screenings" />
              <Bar dataKey="sam" fill={C.terra} radius={[4, 4, 0, 0]} name="SAM" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 20, marginBottom: 28 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {diagData.length > 0 && <div><SectionHead>Diagnosis</SectionHead><Card style={{ padding: "12px 4px 4px" }}><ResponsiveContainer width="100%" height={170}><PieChart><Pie data={diagData} cx="50%" cy="50%" outerRadius={58} innerRadius={30} dataKey="value" label={PieLabel} labelLine={{ stroke: C.border }} strokeWidth={2} stroke={C.bg}>{diagData.map((d, i) => <Cell key={i} fill={d.color} />)}</Pie><Tooltip contentStyle={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.cream }} /></PieChart></ResponsiveContainer></Card></div>}
          <div><SectionHead>Stunting</SectionHead><Card style={{ padding: "12px 4px 4px" }}><ResponsiveContainer width="100%" height={150}><PieChart><Pie data={stuntData} cx="50%" cy="50%" outerRadius={48} innerRadius={24} dataKey="value" label={PieLabel} labelLine={{ stroke: C.border }} strokeWidth={2} stroke={C.bg}>{stuntData.map((d, i) => <Cell key={i} fill={d.color} />)}</Pie><Tooltip contentStyle={{ background: C.bg, border: `1px solid ${C.border}`, borderRadius: 8, fontSize: 12, color: C.cream }} /></PieChart></ResponsiveContainer></Card></div>
          <div><SectionHead>Data Integrity</SectionHead><Card style={{ padding: 18, display: "flex", justifyContent: "center" }}><IntegrityGauge value={integ} /></Card></div>
        </div>

        <div>
          <SectionHead>All Records</SectionHead>
          <Card style={{ overflow: "hidden" }}>
            <div style={{ padding: "10px 14px", borderBottom: `1px solid ${C.border}` }}>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, diagnosis, clinic..."
                style={{ width: "100%", padding: "9px 12px", borderRadius: 8, fontSize: 13, background: C.bg, border: `1px solid ${C.border}`, color: C.cream, fontFamily: font, outline: "none", boxSizing: "border-box" }} />
            </div>
            <div style={{ maxHeight: 560, overflowY: "auto" }}>
              <div style={{ display: "grid", gridTemplateColumns: "85px 1fr 48px 48px 60px 95px 75px", padding: "7px 14px", fontSize: 10, color: C.dim, letterSpacing: 0.5, textTransform: "uppercase", borderBottom: `1px solid ${C.border}` }}>
                <span>Date</span><span>Child</span><span>Age</span><span>MUAC</span><span>Diag</span><span>Status</span><span>Clinic</span>
              </div>
              {filtered.map(a => {
                const ch = a.children; const st = getReviewStatus(a);
                return (<div key={a.assessment_id}>
                  <div onClick={() => setExpId(expId === a.assessment_id ? null : a.assessment_id)} style={{
                    display: "grid", gridTemplateColumns: "85px 1fr 48px 48px 60px 95px 75px",
                    padding: "9px 14px", alignItems: "center", cursor: "pointer",
                    borderBottom: `1px solid ${C.border}30`,
                    background: expId === a.assessment_id ? `${C.teal}08` : "transparent",
                  }}>
                    <span style={{ fontSize: 11, fontFamily: mono, color: C.teal }}>{a.assessment_date}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color: C.cream }}>{ch?.first_name} {ch?.father_name?.charAt(0)}.</span>
                    <span style={{ fontSize: 12, color: C.muted }}>{ageStr(a.age_months)}</span>
                    <span style={{ fontSize: 12, fontFamily: mono, color: a.manual_muac_cm < 11.5 ? C.terra : C.muted }}>{a.manual_muac_cm || "—"}</span>
                    <DiagBadge diagnosis={a.nutrition_status} />
                    <StatusPill status={st} />
                    <span style={{ fontSize: 10, color: C.dim, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{a.clinics?.name?.split(" ")[0] || "—"}</span>
                  </div>
                  {expId === a.assessment_id && (
                    <div style={{ padding: "10px 14px 14px", background: C.surface }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, fontSize: 12, marginBottom: 8 }}>
                        <div><span style={{ color: C.dim }}>Weight: </span>{a.weight_kg || "—"} kg</div>
                        <div><span style={{ color: C.dim }}>Height: </span>{a.height_cm || "—"} cm</div>
                        <div><span style={{ color: C.dim }}>Sex: </span>{ch?.sex || "—"}</div>
                        <div><span style={{ color: C.dim }}>Stunting: </span><span style={{ color: a.has_stunting ? C.terra : C.olive }}>{a.has_stunting ? "Yes" : "No"}</span></div>
                        <div><span style={{ color: C.dim }}>Reviewed: </span>{docName(a)}</div>
                        <div><span style={{ color: C.dim }}>Clinic: </span>{a.clinics?.name || "—"}</div>
                      </div>
                      {a.treatment_recommendation && <div style={{ fontSize: 12, color: C.muted, padding: "6px 8px", borderRadius: 6, background: C.bg }}><span style={{ color: C.teal, fontWeight: 600 }}>Tx: </span>{a.treatment_recommendation}</div>}
                      {getDangerSigns(a).length > 0 && <div style={{ marginTop: 6, display: "flex", gap: 4 }}>{getDangerSigns(a).map(d => <span key={d} style={{ fontSize: 10, padding: "2px 6px", borderRadius: 4, background: `${C.terra}12`, color: C.terra }}>⚠ {d}</span>)}</div>}
                    </div>
                  )}
                </div>);
              })}
              {filtered.length === 0 && <div style={{ padding: 28, textAlign: "center", color: C.dim, fontSize: 13 }}>No matches.</div>}
            </div>
          </Card>
        </div>
      </div>

      <SectionHead>Activity Map</SectionHead>
      <GpsMap assessments={assessments} />
    </div>
  );
}

// ═══════════════════════════════════════════════════════
// APP SHELL
// ═══════════════════════════════════════════════════════

export default function App() {
  const [user, setUser] = useState(null);
  if (!user) return <LoginScreen onLogin={setUser} />;

  return (
    <div style={{ minHeight: "100vh", background: C.bg, fontFamily: font, color: C.cream }}>
      <link href="https://fonts.googleapis.com/css2?family=Source+Sans+3:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />

      {/* Nav */}
      <div style={{ height: 56, padding: "0 24px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: `1px solid ${C.border}`, background: C.surface, position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 32, height: 32, borderRadius: 8, background: C.navy, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700, color: C.teal }}>B</div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700 }}>Supervisor Dashboard</div>
            <div style={{ fontSize: 10, color: C.dim, letterSpacing: 0.5 }}>BARAKAT STRATEGIES</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ padding: "4px 12px", borderRadius: 6, background: C.bg, fontSize: 11, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", color: user.role === "doctor" ? C.teal : C.olive }}>
            {user.role}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 28, height: 28, borderRadius: 7, background: C.navy, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: C.teal }}>
              {user.full_name?.charAt(0)}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>{user.full_name}</div>
              <div style={{ fontSize: 10, color: C.dim }}>{user.clinics?.name || "—"}</div>
            </div>
          </div>
          <button onClick={() => setUser(null)} style={{ padding: "5px 10px", borderRadius: 6, fontSize: 11, fontWeight: 600, background: `${C.terra}15`, color: C.terra, border: "none", cursor: "pointer", fontFamily: font }}>Sign Out</button>
        </div>
      </div>

      <Content user={user} />

      <div style={{ padding: "14px 24px", borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "space-between", fontSize: 10, color: C.dim, fontFamily: mono }}>
        <span>Barakat Strategies © 2026</span>
        <span>Supabase: {SB_URL.split("//")[1]?.split(".")[0]}</span>
      </div>
    </div>
  );
}

function Content({ user }) {
  const { assessments, users, loading, error, reload } = useData(user);
  if (loading) return <Spinner />;
  if (error) return <ErrorBanner msg={error} />;
  if (!assessments.length) return <div style={{ textAlign: "center", padding: 50, color: C.dim }}><div style={{ fontSize: 15, marginBottom: 6 }}>No data found.</div><div style={{ fontSize: 13 }}>Run <strong>seed-data.sql</strong> in Supabase SQL Editor.</div></div>;
  return user.role === "doctor"
    ? <DoctorView user={user} assessments={assessments} allUsers={users} onReload={reload} />
    : <SupervisorView assessments={assessments} allUsers={users} />;
}