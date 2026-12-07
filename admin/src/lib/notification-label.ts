// A notification's sentence, from the type the API sends.
//
// The type is module.event - "certificate.submitted", "contact.received" - and next-intl reads a dot in a key as a
// path separator, so a message filed under the flat key "types.certificate.submitted" can never be found by
// t("types.certificate.submitted"): the lookup walks into types.certificate and then wants a "submitted" inside it.
// messages/*.json therefore keeps one nested object per module, and a type's sentence sits at the same path as the
// type itself. Adding a type is one line in each messages file under the module it belongs to, and nothing here:
//
//   "certificate": { "approved": "..." }   →   type "certificate.approved"
//
// The rule to hold: the message path is the type string. No dotted keys anywhere under notifications.types.

export type NotificationTranslator = {
  has(key: string): boolean;
  (key: string, values?: Record<string, string>): string;
};

export const notificationLabelKey = (type: string) => `types.${type}`;

// The sentence, or the raw type when the admin has no sentence for it - visible, never silent, and never a blank row.
export function notificationLabel(
  t: NotificationTranslator,
  item: { type: string; payload: Record<string, string> },
): string {
  const key = notificationLabelKey(item.type);
  return t.has(key) ? t(key, item.payload) : item.type;
}
