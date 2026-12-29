// The eight kinds of the register (DocumentKind on the backend). The first is generated from an enrollment, the second
// is a form filled in here, and the rest are prepared outside the system and arrive as a PDF.
export const documentKinds = [
  "ResultsTranscript",
  "ProfessionalAssessment",
  "ReadinessAssessment",
  "InternalAudit",
  "ImplementationSupport",
  "FollowUp",
  "Manual",
  "InstitutionalManual",
] as const;

export type DocumentKind = (typeof documentKinds)[number];

export const uploadedKinds: readonly DocumentKind[] = ["ReadinessAssessment", "InternalAudit", "ImplementationSupport", "FollowUp", "Manual", "InstitutionalManual"];

// An uploaded document's PDF in each language, as the API names them. One of the two is enough.
export const sourceFields = ["sourceFileId", "sourceFileArId"] as const;

export type SourceField = (typeof sourceFields)[number];

// The books whose QR is printed inside them: drafted before their PDF exists.
export const isBook = (kind: DocumentKind) => kind === "Manual" || kind === "InstitutionalManual";

export const isUploaded = (kind: string): kind is DocumentKind => uploadedKinds.includes(kind as DocumentKind);
