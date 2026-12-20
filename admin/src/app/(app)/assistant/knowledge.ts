// Values the knowledge API takes (AssistantEnums.cs, AssistantTools.cs).
export const AUDIENCES = ["Visitor", "Trainee", "Facility", "Verifier", "Staff"] as const;
export const SOURCES = ["Static", "Live", "Handoff"] as const;
export const TOOLS = ["verify", "programs", "cohorts", "magazine", "badge"] as const;

export type Entry = {
  id: string;
  audience: string;
  source: string;
  tool?: string | null;
  questionAr: string;
  questionEn?: string | null;
  variants?: string | null;
  answerAr?: string | null;
  answerEn?: string | null;
  permission?: string | null;
  status: string;
  reviewedAt?: string | null;
  updatedAt: string;
};
