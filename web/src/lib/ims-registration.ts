// The registration travels as a contact message, so it reaches the institute's inbox and its bell with no new store.
// The first line is what the inbox shows as the excerpt, so it names the diploma. Limits keep the whole text under
// the API's 4000 characters.
export const limits = { country: 80, jobTitle: 120, employer: 160, notes: 1500 };

export function registrationMessage(values: Record<string, string>): string {
  return [
    "تسجيل في الدبلومة المهنية في نظم الإدارة المتكاملة (IMS)",
    `الدولة: ${values.country.trim()}`,
    `الوظيفة: ${values.jobTitle.trim()}`,
    values.employer?.trim() && `جهة العمل: ${values.employer.trim()}`,
    values.notes?.trim() && `ملاحظات: ${values.notes.trim()}`,
  ]
    .filter(Boolean)
    .join("\n");
}
