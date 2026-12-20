// The contact message a handoff sends: the visitor's note, then the conversation so the team need not ask again.
// The system caps a message at 4,000 characters (CreateContactMessageDtoValidator), so the oldest turns go first.
export const MAX_MESSAGE = 4000;

export type HandoffTurn = { role: "user" | "assistant"; content: string };
export type HandoffLabels = { transcript: string; visitor: string; assistant: string };

export function handoffMessage(note: string, turns: HandoffTurn[], labels: HandoffLabels, max = MAX_MESSAGE): string {
  const text = note.trim();
  const lines = turns.map((turn) => `${turn.role === "user" ? labels.visitor : labels.assistant}: ${turn.content}`);
  const compose = (kept: string[]) =>
    kept.length === 0 ? text : [text, `— ${labels.transcript} —\n${kept.join("\n")}`].filter(Boolean).join("\n\n");
  let start = 0;
  while (start < lines.length && compose(lines.slice(start)).length > max) start++;
  return compose(lines.slice(start)).slice(0, max);
}
