// The six badge fields (BadgeType on the backend), in guide order. The code is what the number carries: BDG-{code}.
export const badgeTypes = ["Ims", "Iso9001", "Iso14001", "Iso45001", "Iso22000", "QualificationCompleted"] as const;

export type BadgeType = (typeof badgeTypes)[number];
