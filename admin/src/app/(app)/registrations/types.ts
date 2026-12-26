export const STATUSES = ["New", "Contacted", "Accepted", "Declined"] as const;
export type Status = (typeof STATUSES)[number];

export type Counts = { new: number; contacted: number; accepted: number; declined: number };
export type PageCard = { programId: string; programTitle: string; slug: string; url: string; isOpen: boolean; counts: Counts };

export const QUESTION_TYPES = ["Text", "LongText", "Choice", "Number", "Date"] as const;
export type Question = { id?: string | null; labelAr: string; label?: string | null; type: string; required: boolean; options: string[] };
export type PageDetails = {
  programId: string; programTitle: string; exists: boolean; slug: string; url: string; isOpen: boolean;
  feeTextAr?: string | null; feeText?: string | null; receivesAr?: string | null; receives?: string | null;
  questions: Question[]; counts: Counts;
};

export type Request = {
  id: string; name: string; email: string; phone: string; status: Status; createdAt: string;
  answers: { questionId: string; question: string; value: string }[];
};
