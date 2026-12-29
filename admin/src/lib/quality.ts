// The shapes the assessment, finding and department endpoints answer with.
export type Verdict = "Incomplete" | "NotReady" | "Conditional" | "Ready";
export type Gate = "NotStarted" | "InProgress" | "Passed" | "Blocked";
export type Score = { total: number; met: number; partial: number; unmet: number; notApplicable: number; unreviewed: number; criticalOpen: number; verdict: Verdict; gates: Gate[] };

export const assessmentTypes = ["IntegratedInternalAudit", "PreOperationReadiness", "FollowUp"] as const;
export const projectStages = ["PreOperationHandover", "InOperation"] as const;
export const assessmentStatuses = ["Draft", "PendingReview", "PendingApproval", "Approved"] as const;
export const itemResults = ["Met", "Partial", "Unmet", "NotApplicable"] as const;
export const findingClasses = ["Major", "Minor", "Observation", "Opportunity"] as const;
export const findingStatuses = ["Open", "AwaitingVerification", "Closed"] as const;
export const followUpKinds = ["RegisterUpdate", "FieldVisit", "ReadinessMeeting", "AnnualReview"] as const;

export type AssessmentProfile = {
  id: string; number: string; facilityId: string; facilityName: string; leadAuditor: string; auditDate: string;
  status: (typeof assessmentStatuses)[number]; score: Score;
};

export type Answer = { position: number; result?: string | null; note?: string | null; evidenceFileId?: string | null };
export type Item = Answer & { text: string; party: string; critical: boolean };
export type PlanRow = { position: number; action: string; critical: boolean; responsible: string; dueOn?: string | null };

export type Finding = {
  id: string; number: string; facilityId: string; facilityName: string; assessmentId?: string | null; assessmentNumber?: string | null;
  itemPosition?: number | null; itemText?: string | null; class: (typeof findingClasses)[number]; status: (typeof findingStatuses)[number];
  requirement: string; evidence: string; responsible: string; department?: string | null; dueOn?: string | null; overdue: boolean; resolution?: string | null;
  resolutionFileId?: string | null; resolvedAt?: string | null; verificationNote?: string | null; closedAt?: string | null; createdAt: string; resolvedByCaller: boolean;
};

export type Assessment = AssessmentProfile & {
  type: string; stage: string; revision: number; owner?: string | null; operator?: string | null; facilitiesManager?: string | null;
  conclusion?: string | null; returnReason?: string | null;
  standards: { code: string; name: string; applies: boolean }[];
  areas: { code: string; name: string; excludedReason?: string | null }[];
  groups: { name: string; items: Item[] }[];
  gateNames: string[];
  plan: PlanRow[];
  followUps: { id: string; kind: string; dueOn: string; note?: string | null; doneAt?: string | null }[];
  findings: Finding[];
  signatures: { role: string; name?: string | null; at?: string | null }[];
  callerIsAuditor: boolean;
  measurementNumber?: string | null;
};

export type QuestionAnswer = {
  position: number; evidenceReference?: string | null; evidenceFileId?: string | null; result?: string | null; note?: string | null; responsible?: string | null; dueOn?: string | null;
};
export type Question = QuestionAnswer & { code: string; text: string; requiredEvidence: string; gate: number; priority: "Critical" | "High" | "Normal" };
export type PartyScore = { total: number; critical: number; answered: number; met: number; criticalOpen: number; percent: number; decision: "Pending" | "NoGo" | "Go" };

// The readiness measurement of an assessment (form MQ).
export type Measurement = {
  assessmentId: string; assessmentNumber: string; facilityName: string; number: string; revision: number; closedAt?: string | null; closedBy?: string | null;
  score: {
    total: number; met: number; partial: number; unmet: number; notApplicable: number; unanswered: number; criticalOpen: number; highWithoutPlan: number;
    verdict: "Incomplete" | "NotAllowed" | "PlanMissing" | "Conditional" | "Allowed"; gates: Gate[]; parties: PartyScore[];
  };
  gateNames: string[];
  parties: { party: "Owner" | "Operator" | "Facilities" | "All"; name: string; company?: string | null; signedCopyFileId?: string | null; questions: Question[] }[];
};

export type GroupResult = { name: string; met: number; partial: number; unmet: number };
export type Upcoming = { kind: string; on: string; title: string; reference?: string | null; recordId: string };

export type QualityDepartment = {
  qualifiedFacilities: number; activeBadges: number; badgesExpiringSoon: number; assessmentsThisYear: number; assessmentsByMonth: number[];
  openAssessments: number; openNonconformities: number; openMajor: number; openByClass: Record<string, number>;
  findingsByMonth: { month: string; opened: number; closed: number }[]; latest: AssessmentProfile[]; groups: GroupResult[]; upcoming: Upcoming[];
};

export type TrainingDepartment = {
  activeTrainees: number; runningCohorts: number; certificatesThisYear: number; finishedTrainees: number; completedTrainees: number; pendingTransfers: number;
  registeredThisYear: number[]; registeredLastYear: number[]; journey: { registered: number; paid: number; completed: number; certified: number };
  cohorts: { id: string; code: string; program: string; startDate: string; seats: number; capacity: number }[];
  programs: { programId: string; code: string; title: string; certificates: number }[];
  upcoming: Upcoming[];
  tasks: { kind: string; personName: string; program: string; cohortId: string; enrollmentId: string; since: string }[];
};

export const itemNumber = (position: number) => String(position).padStart(3, "0");
