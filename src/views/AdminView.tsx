import { useCallback, useEffect, useMemo, useState } from "react";
import type { Locale } from "../i18n";
import {
  fetchAudit,
  fetchContributions,
  fetchHealth,
  fetchMe,
  downloadContributionFile,
  fetchReports,
  moderateContribution,
  updateReport,
  type AuditEntry,
  type AuthUser,
  type ContributionRecord,
  type ReportRecord,
} from "../lib/api";
import { clearAuthSession, readAuthSession } from "../lib/auth";

interface AdminCopy {
  heading: string;
  intro: string;
  authUnavailableTitle: string;
  authUnavailableBody: string;
  signOut: string;
  signedIn: string;
  noAccess: string;
  tabs: { contributions: string; reports: string; audit: string };
  statWorks: string;
  statContrib: string;
  statReports: string;
  statAudit: string;
  all: string;
  states: Record<string, string>;
  columns: {
    title: string;
    creator: string;
    type: string;
    status: string;
    actions: string;
    work: string;
    reason: string;
    note: string;
    time: string;
    actor: string;
    action: string;
    entity: string;
    details: string;
    file: string;
    rights: string;
    consent: string;
  };
  download: string;
  downloading: string;
  downloadFailed: string;
  save: string;
  saved: string;
  notesPh: string;
  loading: string;
  loadError: string;
  empty: string;
  refresh: string;
  backHome: string;
}

const copy: Record<Locale, AdminCopy> = {
  so: {
    heading: "Konsolka shaqaalaha.",
    intro: "Hubi codsiyada, warbixinada iyo taariikhda nidaamka.",
    authUnavailableTitle: "Galitaanka shaqaalaha lama hawlgelin.",
    authUnavailableBody:
      "Iimayl ama lambar taleefan lama xiriirin. Konsolkan wuxuu shaqeynayaa marka nidaam awoodsiin dhab ah lagu xiro.",
    signOut: "Ka bax",
    signedIn: "Waxaad ku galay {name}",
    noAccess: "Akoonkan ma laha ogolaansho shaqaale.",
    tabs: { contributions: "Codsiyada", reports: "Warbixinada", audit: "Diiwaanka" },
    statWorks: "Walxaha kaydka",
    statContrib: "Codsiyada",
    statReports: "Warbixinada furan",
    statAudit: "Diiwaannada",
    all: "Dhammaan",
    states: {
      submitted: "La gudbiyay",
      in_review: "La eegayo",
      needs_info: "Macluumaad dheeraad ah",
      approved: "La ansixiyay",
      published: "La daabacay",
      rejected: "La diiday",
      archived: "La kaydiyay",
      withdrawn: "La laalay",
      taken_down: "La dejiyay",
      open: "Furan",
      resolved: "La xalliyay",
      dismissed: "La diiday",
    },
    columns: {
      title: "Cinwaanka",
      creator: "Qoraa",
      type: "Nooca",
      status: "Xaaladda",
      actions: "Ficil",
      work: "Walxaha",
      reason: "Sababta",
      note: "Faahfaahin",
      time: "Waqtiga",
      actor: "Falka",
      action: "Waxa la sameeyay",
      entity: "Shayga",
      details: "Faahfaahin",
      file: "Faylka",
      rights: "Xuquuqda",
      consent: "Oggolaanshaha",
    },
    download: "Soo deji faylka",
    downloading: "Waa la soo dejinayaa…",
    downloadFailed: "Faylka lama soo dejin karin.",
    save: "Kaydi",
    saved: "La kaydiyay",
    notesPh: "Qoraal go'aan…",
    loading: "Waa la soo rarayaa…",
    loadError: "Xogta lama soo rari karin. Hubi in API-ga uu shaqeynayo.",
    empty: "Waxba lama helin.",
    refresh: "Cusbooneysii",
    backHome: "Ku noqo bogga hore",
  },
  en: {
    heading: "Staff console.",
    intro: "Review contribution requests, reports and the system audit trail.",
    authUnavailableTitle: "Staff sign-in is not configured yet.",
    authUnavailableBody:
      "Email and phone verification has not been connected. This console will be available once a real authentication provider is configured.",
    signOut: "Sign out",
    signedIn: "Signed in as {name}",
    noAccess: "This account does not have staff access.",
    tabs: { contributions: "Contributions", reports: "Reports", audit: "Audit log" },
    statWorks: "Catalogue works",
    statContrib: "Contributions",
    statReports: "Open reports",
    statAudit: "Audit entries",
    all: "All",
    states: {
      submitted: "Submitted",
      in_review: "In review",
      needs_info: "Needs info",
      approved: "Approved",
      published: "Published",
      rejected: "Rejected",
      archived: "Archived",
      withdrawn: "Withdrawn",
      taken_down: "Taken down",
      open: "Open",
      resolved: "Resolved",
      dismissed: "Dismissed",
    },
    columns: {
      title: "Title",
      creator: "Creator",
      type: "Type",
      status: "Status",
      actions: "Action",
      work: "Work",
      reason: "Reason",
      note: "Note",
      time: "Time",
      actor: "Actor",
      action: "Action",
      entity: "Entity",
      details: "Details",
      file: "File",
      rights: "Rights",
      consent: "Consent",
    },
    download: "Download file",
    downloading: "Downloading…",
    downloadFailed: "The file could not be downloaded.",
    save: "Save",
    saved: "Saved",
    notesPh: "Decision note…",
    loading: "Loading…",
    loadError: "Could not load data. Check that the API server is running.",
    empty: "Nothing here yet.",
    refresh: "Refresh",
    backHome: "Back to home",
  },
  ar: {
    heading: "لوحة الموظفين.",
    intro: "راجع طلبات الإيداع والتقارير وسجل تدقيق النظام.",
    authUnavailableTitle: "تسجيل دخول الموظفين غير مُفعّل بعد.",
    authUnavailableBody:
      "لم يتم ربط التحقق عبر البريد الإلكتروني أو الهاتف. ستتوفر هذه اللوحة بعد إعداد مزوّد مصادقة حقيقي.",
    signOut: "تسجيل الخروج",
    signedIn: "مسجّل الدخول باسم {name}",
    noAccess: "هذا الحساب لا يملك صلاحية الموظفين.",
    tabs: { contributions: "طلبات الإيداع", reports: "التقارير", audit: "سجل التدقيق" },
    statWorks: "مواد الفهرس",
    statContrib: "طلبات الإيداع",
    statReports: "تقارير مفتوحة",
    statAudit: "قيود التدقيق",
    all: "الكل",
    states: {
      submitted: "مُرسَل",
      in_review: "قيد المراجعة",
      needs_info: "بحاجة لمعلومات",
      approved: "موافَق عليه",
      published: "منشور",
      rejected: "مرفوض",
      archived: "مؤرشف",
      withdrawn: "مسحوب",
      taken_down: "مُزال",
      open: "مفتوح",
      resolved: "تمّت المعالجة",
      dismissed: "مرفوض",
    },
    columns: {
      title: "العنوان",
      creator: "المنشئ",
      type: "النوع",
      status: "الحالة",
      actions: "إجراء",
      work: "المادة",
      reason: "السبب",
      note: "ملاحظة",
      time: "الوقت",
      actor: "الفاعل",
      action: "الإجراء",
      entity: "الكيان",
      details: "التفاصيل",
      file: "الملف",
      rights: "الحقوق",
      consent: "الموافقة",
    },
    download: "نزّل الملف",
    downloading: "جارٍ التنزيل…",
    downloadFailed: "تعذّر تنزيل الملف.",
    save: "احفظ",
    saved: "تم الحفظ",
    notesPh: "ملاحظة القرار…",
    loading: "جارٍ التحميل…",
    loadError: "تعذّر تحميل البيانات. تأكد من تشغيل خادم API.",
    empty: "لا يوجد شيء بعد.",
    refresh: "تحديث",
    backHome: "العودة للرئيسية",
  },
};

const CONTRIBUTION_STATES = ["submitted", "in_review", "needs_info", "approved", "published", "rejected", "archived", "withdrawn", "taken_down"];
const REPORT_STATES = ["open", "in_review", "resolved", "dismissed"];

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ContributionRow({
  record,
  token,
  c,
  onUpdated,
}: {
  record: ContributionRecord;
  token: string;
  c: AdminCopy;
  onUpdated: (record: ContributionRecord) => void;
}) {
  const [state, setState] = useState(record.state);
  const [notes, setNotes] = useState(record.decision_notes ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadFailed, setDownloadFailed] = useState(false);

  const save = async () => {
    setSaving(true);
    setFailed(false);
    const result = await moderateContribution(token, record.id, state, notes);
    setSaving(false);
    if (result.ok && result.data?.contribution) {
      onUpdated(result.data.contribution);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } else {
      setFailed(true);
    }
  };

  const download = async () => {
    setDownloading(true);
    setDownloadFailed(false);
    const blob = await downloadContributionFile(token, record.id);
    setDownloading(false);
    if (!blob) {
      setDownloadFailed(true);
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = record.file_name || "upload.bin";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  return (
    <article className="admin-card">
      <div className="admin-card-head">
        <span className="mono">{record.reference}</span>
        <span className={`state-pill state-${state}`}>{c.states[state] ?? state}</span>
      </div>
      <h2>{record.title}</h2>
      <p className="admin-card-meta">
        {c.columns.type}: {record.type} · {c.columns.creator}: {record.creator || "—"} · {record.place || "—"}
      </p>
      {record.description && <p className="admin-card-desc">{record.description}</p>}
      <details className="admin-details">
        <summary>{c.columns.details}</summary>
        <dl className="admin-facts">
          <div>
            <dt>{c.columns.file}</dt>
            <dd>
              {record.file_name || "—"}
              {record.file_size ? ` · ${formatBytes(record.file_size)}` : ""}
            </dd>
          </div>
          <div><dt>{c.columns.rights}</dt><dd>{record.rights_choice || "—"}</dd></div>
          <div><dt>{c.columns.consent}</dt><dd>{record.consent || "—"}</dd></div>
          <div><dt>{c.columns.time}</dt><dd>{record.created_at}</dd></div>
          {record.file_sha256 && (
            <div className="wide"><dt>SHA-256</dt><dd className="admin-hash">{record.file_sha256}</dd></div>
          )}
        </dl>
      </details>
      <div className="admin-controls">
        <label>
          <span className="visually-hidden">{c.columns.status}</span>
          <select value={state} onChange={(event) => setState(event.target.value)} aria-label={c.columns.status}>
            {CONTRIBUTION_STATES.map((value) => (
              <option key={value} value={value}>{c.states[value] ?? value}</option>
            ))}
          </select>
        </label>
        <label className="admin-note">
          <span className="visually-hidden">{c.columns.note}</span>
          <input value={notes} placeholder={c.notesPh} onChange={(event) => setNotes(event.target.value)} aria-label={c.columns.note} />
        </label>
        {Boolean(record.file_size) && (
          <button className="btn btn-outline btn-small" type="button" onClick={download} disabled={downloading}>
            {downloading ? c.downloading : c.download}
          </button>
        )}
        <button className="btn btn-teal btn-small" type="button" onClick={save} disabled={saving}>
          {saved ? c.saved : c.save}
        </button>
      </div>
      {failed && <p className="field-error" role="alert">{c.loadError}</p>}
      {downloadFailed && <p className="field-error" role="alert">{c.downloadFailed}</p>}
    </article>
  );
}

function ReportRow({
  record,
  token,
  c,
  onUpdated,
}: {
  record: ReportRecord;
  token: string;
  c: AdminCopy;
  onUpdated: (record: ReportRecord) => void;
}) {
  const [state, setState] = useState(record.state);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [failed, setFailed] = useState(false);

  const save = async () => {
    setSaving(true);
    setFailed(false);
    const result = await updateReport(token, record.id, state);
    setSaving(false);
    if (result.ok && result.data?.report) {
      onUpdated(result.data.report);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } else {
      setFailed(true);
    }
  };

  return (
    <article className="admin-card">
      <div className="admin-card-head">
        <span className="mono">{record.reference}</span>
        <span className={`state-pill state-${state}`}>{c.states[state] ?? state}</span>
      </div>
      <h2>{record.reason}</h2>
      <p className="admin-card-meta">{c.columns.work}: {record.work_code} · {record.created_at}</p>
      {record.note && <p className="admin-card-desc">{record.note}</p>}
      <div className="admin-controls">
        <label>
          <span className="visually-hidden">{c.columns.status}</span>
          <select value={state} onChange={(event) => setState(event.target.value)} aria-label={c.columns.status}>
            {REPORT_STATES.map((value) => (
              <option key={value} value={value}>{c.states[value] ?? value}</option>
            ))}
          </select>
        </label>
        <button className="btn btn-teal btn-small" type="button" onClick={save} disabled={saving}>
          {saved ? c.saved : c.save}
        </button>
      </div>
      {failed && <p className="field-error" role="alert">{c.loadError}</p>}
    </article>
  );
}

export default function AdminView({ locale }: { locale: Locale }) {
  const c = copy[locale];
  const initial = useMemo(() => readAuthSession(), []);
  const [token, setToken] = useState(initial?.token ?? "");
  const [user, setUser] = useState<AuthUser | null>(initial?.user ?? null);
  const [checking, setChecking] = useState(Boolean(initial?.token));

  const [tab, setTab] = useState<"contributions" | "reports" | "audit">("contributions");
  const [contributions, setContributions] = useState<ContributionRecord[]>([]);
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [works, setWorks] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [filter, setFilter] = useState("all");

  const isStaff = Boolean(user && user.roles.some((role) => ["cataloguer", "reviewer", "admin"].includes(role)));
  const canReview = Boolean(user && user.roles.some((role) => ["reviewer", "admin"].includes(role)));
  const isAdmin = Boolean(user?.roles.includes("admin"));

  const signOut = useCallback(() => {
    clearAuthSession();
    setToken("");
    setUser(null);
    setContributions([]);
    setReports([]);
    setAudit([]);
  }, []);

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    let cancelled = false;
    fetchMe(token).then((result) => {
      if (cancelled) return;
      if (result.ok && result.data?.user) {
        setUser(result.data.user);
      } else if (result.status === 401) {
        signOut();
      }
      setChecking(false);
    });
    return () => {
      cancelled = true;
    };
  }, [token, signOut]);

  const loadDashboard = useCallback(async () => {
    if (!token || !user) return;
    setLoading(true);
    setLoadError(false);
    const staff = user.roles.some((role) => ["cataloguer", "reviewer", "admin"].includes(role));
    const review = user.roles.some((role) => ["reviewer", "admin"].includes(role));
    const admin = user.roles.includes("admin");
    if (!staff) {
      setLoading(false);
      return;
    }
    const [contribResult, reportResult, auditResult, healthResult] = await Promise.all([
      fetchContributions(token),
      review ? fetchReports(token) : Promise.resolve({ ok: true, status: 200, data: { reports: [] as ReportRecord[] } }),
      admin ? fetchAudit(token) : Promise.resolve({ ok: true, status: 200, data: { entries: [] as AuditEntry[] } }),
      fetchHealth(),
    ]);
    if (!contribResult.ok) {
      setLoadError(true);
    } else {
      setContributions(contribResult.data?.contributions ?? []);
    }
    setReports(reportResult.data?.reports ?? []);
    setAudit(auditResult.data?.entries ?? []);
    setWorks(healthResult.data?.works ?? 0);
    setLoading(false);
  }, [token, user]);

  useEffect(() => {
    if (token && user && isStaff) void loadDashboard();
  }, [token, user, isStaff, loadDashboard]);

  useEffect(() => {
    if (!canReview && tab === "reports") setTab("contributions");
    if (!isAdmin && tab === "audit") setTab("contributions");
  }, [canReview, isAdmin, tab]);

  const visibleContributions = filter === "all" ? contributions : contributions.filter((entry) => entry.state === filter);
  const visibleReports = filter === "all" ? reports : reports.filter((entry) => entry.state === filter);

  return (
    <section className="page-view admin-view">
      <div className="wrap">
        <div className="admin-top">
          <div>
            <h1 className="page-title">{c.heading}</h1>
            <p className="page-intro">{c.intro}</p>
          </div>
          <a className="section-link" href="#/">
            <span aria-hidden="true">←</span> {c.backHome}
          </a>
        </div>

        {checking ? (
          <p className="page-empty" role="status">{c.loading}</p>
        ) : !user || !token ? (
          <div className="admin-signin">
            <h2>{c.authUnavailableTitle}</h2>
            <p>{c.authUnavailableBody}</p>
          </div>
        ) : !isStaff ? (
          <div className="admin-signin">
            <h2>{c.signedIn.replace("{name}", user.displayName)}</h2>
            <p role="alert">{c.noAccess}</p>
            <button className="btn btn-outline" type="button" onClick={signOut}>{c.signOut}</button>
          </div>
        ) : (
          <>
            <div className="admin-session">
              <p>
                {c.signedIn.replace("{name}", user.displayName)}{" "}
                <span className="mono admin-roles">{user.roles.join(" · ")}</span>
              </p>
              <div className="admin-session-actions">
                <button className="btn btn-outline btn-small" type="button" onClick={() => void loadDashboard()} disabled={loading}>
                  {c.refresh}
                </button>
                <button className="btn btn-outline btn-small" type="button" onClick={signOut}>{c.signOut}</button>
              </div>
            </div>

            <div className="admin-stats">
              <div><span className="mono">{c.statWorks}</span><strong>{works || "—"}</strong></div>
              <div><span className="mono">{c.statContrib}</span><strong>{contributions.length}</strong></div>
              <div><span className="mono">{c.statReports}</span><strong>{reports.filter((entry) => entry.state === "open").length}</strong></div>
              <div><span className="mono">{c.statAudit}</span><strong>{isAdmin ? audit.length : "—"}</strong></div>
            </div>

            <div className="admin-tabs" role="tablist" aria-label={c.heading}>
              <button type="button" role="tab" aria-selected={tab === "contributions"} className={tab === "contributions" ? "active" : ""} onClick={() => { setTab("contributions"); setFilter("all"); }}>
                {c.tabs.contributions} ({contributions.length})
              </button>
              {canReview && (
                <button type="button" role="tab" aria-selected={tab === "reports"} className={tab === "reports" ? "active" : ""} onClick={() => { setTab("reports"); setFilter("all"); }}>
                  {c.tabs.reports} ({reports.length})
                </button>
              )}
              {isAdmin && (
                <button type="button" role="tab" aria-selected={tab === "audit"} className={tab === "audit" ? "active" : ""} onClick={() => { setTab("audit"); setFilter("all"); }}>
                  {c.tabs.audit} ({audit.length})
                </button>
              )}
            </div>

            {loadError && <p className="field-error" role="alert">{c.loadError}</p>}
            {loading && <p className="page-empty" role="status">{c.loading}</p>}

            {tab !== "audit" && (
              <div className="admin-filters" role="group" aria-label={c.columns.status}>
                <button type="button" className={filter === "all" ? "active" : ""} aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{c.all}</button>
                {(tab === "contributions" ? CONTRIBUTION_STATES : REPORT_STATES).map((state) => (
                  <button key={state} type="button" className={filter === state ? "active" : ""} aria-pressed={filter === state} onClick={() => setFilter(state)}>
                    {c.states[state] ?? state}
                  </button>
                ))}
              </div>
            )}

            {tab === "contributions" && (
              <div className="admin-list" role="tabpanel">
                {visibleContributions.length === 0 && !loading ? (
                  <p className="page-empty">{c.empty}</p>
                ) : (
                  visibleContributions.map((record) => (
                    <ContributionRow
                      key={record.id}
                      record={record}
                      token={token}
                      c={c}
                      onUpdated={(next) => setContributions((current) => current.map((entry) => (entry.id === next.id ? next : entry)))}
                    />
                  ))
                )}
              </div>
            )}

            {tab === "reports" && (
              <div className="admin-list" role="tabpanel">
                {visibleReports.length === 0 && !loading ? (
                  <p className="page-empty">{c.empty}</p>
                ) : (
                  visibleReports.map((record) => (
                    <ReportRow
                      key={record.id}
                      record={record}
                      token={token}
                      c={c}
                      onUpdated={(next) => setReports((current) => current.map((entry) => (entry.id === next.id ? next : entry)))}
                    />
                  ))
                )}
              </div>
            )}

            {tab === "audit" && (
              <div className="admin-list" role="tabpanel">
                {audit.length === 0 && !loading ? (
                  <p className="page-empty">{c.empty}</p>
                ) : (
                  <div className="admin-audit-table-wrap">
                    <table className="admin-audit-table">
                      <thead>
                        <tr>
                          <th scope="col">{c.columns.time}</th>
                          <th scope="col">{c.columns.actor}</th>
                          <th scope="col">{c.columns.action}</th>
                          <th scope="col">{c.columns.entity}</th>
                          <th scope="col">{c.columns.note}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {audit.map((entry) => (
                          <tr key={entry.id}>
                            <td>{entry.created_at}</td>
                            <td>{entry.actor}</td>
                            <td><span className="mono">{entry.action}</span></td>
                            <td>{entry.entity}</td>
                            <td>{entry.detail ?? "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
