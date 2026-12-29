import { addDays } from "./calendar";
import type { Gate, PlanRow, Score, Verdict } from "./quality";

// The facility portal: its pages and the shapes /api/v1/portal answers with. The API enforces who opens what
// (PortalPolicies); this decides what is offered.
export const portalRoles = ["GeneralManager", "QualityManager", "DepartmentHead", "Employee"] as const;
export type PortalRole = (typeof portalRoles)[number];
export type Portal = { open: boolean; facility: string; holding?: string | null; role: PortalRole; departmentId?: string | null; department?: string | null; sections: PortalSection[] };

// The pages, in menu order. Which ones an account opens comes with it (sections): its role's defaults, or what the
// facility's general manager chose.
export const portalSections = ["home", "readiness", "findings", "badges", "assistant", "guides", "training", "requests", "payments", "users", "facility", "activity"] as const;
export type PortalSection = (typeof portalSections)[number];
// The roles whose sections the general manager chooses; the users section is never given away.
export const grantedRoles = ["QualityManager", "DepartmentHead", "Employee"] as const;
export const grantable = portalSections.filter((s) => s !== "users");
export type PortalAccess = { roles: Record<(typeof grantedRoles)[number], PortalSection[]> };

export const portalGroups = {
  follow: ["home", "readiness", "findings", "badges"],
  learn: ["assistant", "guides", "training"],
  institute: ["requests", "payments"],
  admin: ["users", "facility", "activity"],
} as const satisfies Record<string, readonly PortalSection[]>;

export const canOpen = (who: { sections: PortalSection[] }, section: PortalSection) => who.sections.includes(section);
// Sees every department and moves work between them; the others work inside their own.
export const manages = (role: PortalRole) => role === "GeneralManager" || role === "QualityManager";
export const portalHref = (section: PortalSection) => (section === "home" ? "/portal" : `/portal/${section}`);

export type PortalTask = { kind: "Finding" | "Badge" | "Payment"; id: string; title: string; number?: string | null; dueOn?: string | null };
export type PortalAssessment = { number: string; auditDate: string; leadAuditor: string; percent: number; score: Score; gateNames: string[] };
export type TrendPoint = { number: string; date: string; percent: number; verdict: Verdict };
export type Validity = { kind: "Badge" | "Certificate" | "Contract"; title: string; number?: string | null; from: string; until: string };
export type PortalHome = {
  assessment?: PortalAssessment | null; trend: TrendPoint[]; openFindings: number; overdueFindings: number;
  findingMonths: { month: string; opened: number; closed: number }[]; validity: Validity[];
  visits: { kind: string; dueOn: string; note?: string | null }[]; tasks: PortalTask[];
  amountDue?: number | null; openRequests?: number | null; trainees: number; traineesCompleted: number;
};
export type PortalReadiness = {
  assessment?: PortalAssessment | null; trend: TrendPoint[];
  groups: { name: string; percent?: number | null; previousPercent?: number | null }[];
  missing: { position: number; text: string; party: string; critical: boolean; result: "Partial" | "Unmet"; note?: string | null }[];
  plan: PlanRow[]; conclusion?: string | null; measurementAnswered?: number | null; measurementTotal?: number | null;
};
export type PortalFinding = {
  id: string; number: string; class: "Major" | "Minor" | "Observation" | "Opportunity"; status: "Open" | "AwaitingVerification" | "Closed";
  requirement: string; evidence: string; itemText?: string | null; assessmentNumber?: string | null; dueOn?: string | null; overdue: boolean;
  departmentId?: string | null; department?: string | null; departmentNote?: string | null; resolution?: string | null; hasFile: boolean;
  resolvedAt?: string | null; verificationNote?: string | null; closedAt?: string | null; createdAt: string;
};
export type PortalCondition = { position: number; title: string; state: "Missing" | "Sent" | "Accepted"; sentAt?: string | null };
export type PortalBadge = {
  id: string; type: string; typeName: string; scope?: string | null; number?: string | null; verifyUrl?: string | null; status: string;
  issuedAt?: string | null; expiresAt?: string | null; conditions: PortalCondition[];
};
export type PortalBadges = {
  badges: PortalBadge[];
  certificates: { id: string; title: string; serial?: string | null; status: string; issuedAt?: string | null; expiresAt?: string | null; verifyUrl?: string | null; hasFile: boolean }[];
};
export type PortalDocument = { id: string; title: string; kindName: string; number?: string | null; issuedAt?: string | null; hasFile: boolean };
export type PortalTraining = {
  cohorts: { id: string; code: string; program: string; status: string; startDate: string; endDate: string; location?: string | null }[];
  trainees: { id: string; cohortId: string; personId: string; name: string; departmentId?: string | null; status: "Registered" | "Completed" }[];
};
export type PortalPayment = {
  cohortId: string; code: string; program: string; startDate: string; amount: number; state: "Due" | "Sent" | "Paid";
  reference?: string | null; sentAt?: string | null; paidAt?: string | null; rejection?: string | null; hasFile: boolean;
};
export type PortalPayments = { payments: PortalPayment[]; contractNumber?: string | null; contractStartsOn?: string | null; contractEndsOn?: string | null };
export type PortalDetails = {
  name: string; holding?: string | null; commercialRegister?: string | null; activity?: string | null; sites?: string | null;
  email?: string | null; phone?: string | null; address?: string | null; contractNumber?: string | null; contractStartsOn?: string | null; contractEndsOn?: string | null;
};
export type Department = { id: string; name: string };
export type Unanswered = { question: string; count: number; lastAskedAt: string };
export type PortalActivity = { id: string; name: string; role: PortalRole; type: string; subject?: string | null; at: string };
export type Paged<T> = { items: T[]; totalItems: number; totalPages: number; pageIndex: number };

// The institute's screens show these two as well.
export type FacilityAccount = {
  id: string; name: string; email: string; jobTitle?: string | null; role: PortalRole; departmentId?: string | null; department?: string | null;
  isActive: boolean; invited: boolean; lastLoginAt?: string | null; sections: PortalSection[]; ownSections: boolean;
};
export const requestKinds = ["Question", "Training", "ContractRenewal", "BadgeRenewal", "DetailsChange", "DocumentCorrection", "ManualAddition", "Complaint"] as const;
export const requestStatuses = ["Received", "InProgress", "Done"] as const;
export type FacilityRequest = {
  id: string; number: string; facilityId: string; facilityName: string; kind: (typeof requestKinds)[number]; status: (typeof requestStatuses)[number];
  title: string; details?: string | null; reply?: string | null; createdAt: string; updatedAt: string;
};

// Today in Cairo, the calendar the API counts by: the same day on the server and in the browser.
export const cairoToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date());

export const daysUntil = (iso: string, today = cairoToday()) => Math.round((Date.parse(iso.slice(0, 10)) - Date.parse(today)) / 864e5);

// Same letters for the search whichever way they were typed (أ/ا, ة/ه, ى/ي, marks, case).
export const plain = (text: string) =>
  text.toLowerCase().normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0300-\u036F]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

// A department's share of each programme: how many of its people finished out of those enrolled, null where nobody is.
export function competence(training: PortalTraining, departments: Department[]) {
  const programs = [...new Set(training.cohorts.map((c) => c.program))];
  const programOf = new Map(training.cohorts.map((c) => [c.id, c.program]));
  return {
    programs,
    rows: departments.map((d) => ({
      department: d,
      cells: programs.map((program) => {
        const people = training.trainees.filter((x) => x.departmentId === d.id && programOf.get(x.cohortId) === program);
        return people.length ? { done: people.filter((x) => x.status === "Completed").length, all: people.length } : null;
      }),
    })).filter((r) => r.cells.some(Boolean)),
  };
}

// What the bell shows: work due within two weeks, or already late.
export const dueSoon = (tasks: PortalTask[], today = cairoToday()) => tasks.filter((x) => x.dueOn && x.dueOn <= addDays(today, 14));

export const gateTone: Record<Gate, string> = { Passed: "ok", InProgress: "wait", Blocked: "bad", NotStarted: "none" };
export const verdictTone: Record<Verdict, string> = { Ready: "ok", Conditional: "warn", NotReady: "bad", Incomplete: "" };
