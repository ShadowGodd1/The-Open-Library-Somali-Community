import { useEffect, useState } from "react";
import type { Locale } from "../i18n";
import { fetchMyContributions, type AuthUser, type MyContribution } from "../lib/api";
import { clearAuthSession } from "../lib/auth";

export type SyncState = "idle" | "syncing" | "synced" | "error";

interface AccountCopy {
  title: string;
  intro: string;
  signInUnavailableTitle: string;
  signInUnavailableBody: string;
  signOut: string;
  signedIn: string;
  sync: { idle: string; syncing: string; synced: string; error: string };
  contributionsTitle: string;
  contributionsEmpty: string;
  contributionsLoading: string;
  contributionsError: string;
  decision: string;
  states: Record<string, string>;
}

const copy: Record<Locale, AccountCopy> = {
  so: {
    title: "Sii wad liisteydaada.",
    intro: "Liisteydaada kaydsan iyo horay u akhriskaagu waxay ku sii jiraan qalabkan.",
    signInUnavailableTitle: "Galitaanka akoonka lama hawlgelin.",
    signInUnavailableBody:
      "Iimayl ama lambar taleefan lama xiriirin. Wali waxa aad ku kaydsato iyo horay u akhriskaagu waxay ku sii jiraan qalabkan oo keliya; isku waafajinta qalabka kale waxay iman doontaa marka nidaam awoodsiin dhab ah lagu xiro.",
    signOut: "Ka bax",
    signedIn: "Waxaad ku galay {name}",
    sync: {
      idle: "Liisteyda waa la kaydiyay qalabkan.",
      syncing: "Liisteyda waa la isku waafajinayaa…",
      synced: "Liisteyda waa la isku waafajiyay.",
      error: "Isku waafajinta hadda lama sameyn karin — isbeddeladu waxay ku kaydsan yihiin qalabkan.",
    },
    contributionsTitle: "Codsiyadaada",
    contributionsEmpty: "Wali codsi wax ku dar ah ma aadan gudbin.",
    contributionsLoading: "Waa la soo rarayaa…",
    contributionsError: "Codsiyadaada lama soo rari karin.",
    decision: "Qoraal kooxda",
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
    },
  },
  en: {
    title: "Keep your shelf with you.",
    intro: "Your saved list and reading progress stay on this device.",
    signInUnavailableTitle: "Account sign-in is not configured yet.",
    signInUnavailableBody:
      "Email and phone verification has not been connected. Until a real sign-in provider is set up, saved items and reading progress stay on this device only.",
    signOut: "Sign out",
    signedIn: "Signed in as {name}",
    sync: {
      idle: "Your list is stored on this device.",
      syncing: "Syncing your saved list…",
      synced: "Saved list synced.",
      error: "Sync is unavailable right now — changes are saved on this device.",
    },
    contributionsTitle: "Your contributions",
    contributionsEmpty: "You have not submitted anything yet.",
    contributionsLoading: "Loading…",
    contributionsError: "Could not load your contributions.",
    decision: "Reviewer note",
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
    },
  },
  ar: {
    title: "احتفظ برفّك معك.",
    intro: "تبقى قائمتك المحفوظة وتقدّم قراءتك على هذا الجهاز.",
    signInUnavailableTitle: "تسجيل الدخول إلى الحساب غير مُفعّل بعد.",
    signInUnavailableBody:
      "لم يتم ربط التحقق عبر البريد الإلكتروني أو الهاتف. إلى أن يتم إعداد مزوّد تسجيل دخول حقيقي، تبقى المواد المحفوظة وتقدّم القراءة على هذا الجهاز فقط.",
    signOut: "تسجيل الخروج",
    signedIn: "مسجّل الدخول باسم {name}",
    sync: {
      idle: "قائمتك محفوظة على هذا الجهاز.",
      syncing: "جارٍ مزامنة قائمتك…",
      synced: "تمّت مزامنة القائمة.",
      error: "المزامنة غير متاحة الآن — التغييرات محفوظة على هذا الجهاز.",
    },
    contributionsTitle: "مساهماتك",
    contributionsEmpty: "لم ترسل أي طلب بعد.",
    contributionsLoading: "جارٍ التحميل…",
    contributionsError: "تعذّر تحميل مساهماتك.",
    decision: "ملاحظة المراجع",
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
    },
  },
};

export default function AccountPanel({
  locale,
  token,
  user,
  syncState,
}: {
  locale: Locale;
  token: string;
  user: AuthUser | null;
  syncState: SyncState;
}) {
  const c = copy[locale] ?? copy.so;
  const [contributions, setContributions] = useState<MyContribution[]>([]);
  const [loadingContributions, setLoadingContributions] = useState(false);
  const [contributionsError, setContributionsError] = useState(false);

  useEffect(() => {
    if (!token) {
      setContributions([]);
      return;
    }
    let cancelled = false;
    setLoadingContributions(true);
    setContributionsError(false);
    fetchMyContributions(token).then((list) => {
      if (cancelled) return;
      setLoadingContributions(false);
      if (list) setContributions(list);
      else setContributionsError(true);
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const signedIn = Boolean(token && user);

  return (
    <section className="account-panel" aria-labelledby="account-title">
      <div className="account-head">
        <h2 id="account-title">{c.title}</h2>
        <p>{c.intro}</p>
      </div>

      {!signedIn ? (
        <div className="account-form account-unavailable">
          <h3>{c.signInUnavailableTitle}</h3>
          <p>{c.signInUnavailableBody}</p>
        </div>
      ) : (
        <>
          <div className="account-signed">
            <div>
              <p className="account-who">{c.signedIn.replace("{name}", user?.displayName ?? "OLSC")}</p>
              <p className={`account-sync sync-${syncState}`} role="status">
                {c.sync[syncState]}
              </p>
            </div>
            <button className="btn btn-outline btn-small" type="button" onClick={clearAuthSession}>
              {c.signOut}
            </button>
          </div>
          <div className="account-contributions">
            <h3>{c.contributionsTitle}</h3>
            {loadingContributions ? (
              <p role="status">{c.contributionsLoading}</p>
            ) : contributionsError ? (
              <p className="field-error" role="alert">{c.contributionsError}</p>
            ) : contributions.length === 0 ? (
              <p>{c.contributionsEmpty}</p>
            ) : (
              <ul className="account-contrib-list">
                {contributions.map((entry) => (
                  <li key={entry.id}>
                    <div className="account-contrib-top">
                      <span className="mono">{entry.reference}</span>
                      <span className={`state-pill state-${entry.state}`}>{c.states[entry.state] ?? entry.state}</span>
                    </div>
                    <strong>{entry.title}</strong>
                    <small>{entry.type} · {entry.created_at}</small>
                    {entry.decision_notes && (
                      <p>{c.decision}: {entry.decision_notes}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
