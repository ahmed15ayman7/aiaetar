// The seven kinds of the register (DocumentKind on the backend). The first is generated from an enrollment, the second
// is a form filled in here, and the rest are prepared outside the system and arrive as a PDF.
export const documentKinds = [
  "ResultsTranscript",
  "ProfessionalAssessment",
  "ReadinessAssessment",
  "InternalAudit",
  "ImplementationSupport",
  "FollowUp",
  "Manual",
] as const;

export type DocumentKind = (typeof documentKinds)[number];

export const uploadedKinds: readonly DocumentKind[] = ["ReadinessAssessment", "InternalAudit", "ImplementationSupport", "FollowUp", "Manual"];

export const isUploaded = (kind: string): kind is DocumentKind => uploadedKinds.includes(kind as DocumentKind);
