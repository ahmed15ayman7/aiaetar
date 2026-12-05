// Sample data for the screens the walkthrough shows but the backend has no endpoint for yet: payments,
// expenses, the library, reports and settings. It is shaped like the video's own prototype numbers, it is
// labelled as sample everywhere it appears (see components/demo-note.tsx and the shell's badge), and it is
// deleted the moment a real endpoint exists. Never mix a sample figure into a real one.
export const DEMO = true;

export type PaymentRequest = {
  id: string;
  reference: string;
  payer: string;
  program: string;
  amount: number;
  method: "InstaPay" | "BankTransfer" | "Cash";
  status: "Pending" | "Confirmed" | "Rejected";
  submittedAt: string;
};

export const paymentRequests: PaymentRequest[] = [
  { id: "p1", reference: "PAY-2026-00412", payer: "سارة محمود عبد الله", program: "دبلومة الجودة والاعتمادية", amount: 4500, method: "InstaPay", status: "Pending", submittedAt: "2026-12-04" },
  { id: "p2", reference: "PAY-2026-00411", payer: "كريم يوسف سالم", program: "شهادة تأهيل مراجع نظم إدارة", amount: 6200, method: "BankTransfer", status: "Confirmed", submittedAt: "2026-12-03" },
  { id: "p3", reference: "PAY-2026-00410", payer: "منتجع الشاطئ", program: "برنامج تأهيل المنشآت", amount: 18000, method: "BankTransfer", status: "Confirmed", submittedAt: "2026-12-02" },
  { id: "p4", reference: "PAY-2026-00409", payer: "ليلى مصطفى كامل", program: "شهادة إتمام برنامج تدريبي", amount: 3000, method: "Cash", status: "Rejected", submittedAt: "2026-12-01" },
  { id: "p5", reference: "PAY-2026-00408", payer: "فندق النخيل", program: "تجديد اعتماد", amount: 24000, method: "InstaPay", status: "Pending", submittedAt: "2026-11-30" },
];

export type Expense = {
  id: string;
  reference: string;
  category: string;
  description: string;
  amount: number;
  paidAt: string;
  status: "Paid" | "Scheduled" | "Overdue";
};

export const expenses: Expense[] = [
  { id: "e1", reference: "EXP-2026-00118", category: "قاعات وتدريب", description: "إيجار قاعة المراجعين — ديسمبر", amount: 12500, paidAt: "2026-12-01", status: "Paid" },
  { id: "e2", reference: "EXP-2026-00119", category: "طباعة", description: "طباعة شهادات معتمدة (240 نسخة)", amount: 4800, paidAt: "2026-12-03", status: "Paid" },
  { id: "e3", reference: "EXP-2026-00120", category: "تسويق", description: "حملة المنصات — النصف الأول من ديسمبر", amount: 9000, paidAt: "2026-12-10", status: "Scheduled" },
  { id: "e4", reference: "EXP-2026-00121", category: "استضافة", description: "سيرفرات المنصة والسعات", amount: 3200, paidAt: "2026-11-28", status: "Overdue" },
];

export type LibraryItem = {
  id: string;
  title: string;
  kind: "دليل" | "نموذج" | "سياسة" | "تقرير";
  pages: number;
  updatedAt: string;
};

export const libraryItems: LibraryItem[] = [
  { id: "l1", title: "دليل الجودة — الإصدار الثالث", kind: "دليل", pages: 84, updatedAt: "2026-10-02" },
  { id: "l2", title: "سياسة البادجات وشارات المجال", kind: "سياسة", pages: 22, updatedAt: "2026-11-14" },
  { id: "l3", title: "نموذج تقرير المراجعة الداخلية", kind: "نموذج", pages: 6, updatedAt: "2026-09-21" },
  { id: "l4", title: "تقرير الأداء السنوي 2025", kind: "تقرير", pages: 48, updatedAt: "2026-01-30" },
];

// The reports screen's monthly series, in the shape the video's chart uses (this year against last year).
export const issuanceByMonth = {
  thisYear: [62, 71, 84, 79, 96, 108, 97, 112, 121, 118, 134, 142],
  lastYear: [48, 55, 61, 58, 70, 74, 69, 78, 83, 81, 88, 94],
};
