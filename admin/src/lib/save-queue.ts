import type { ApiResult } from "./api";
import type { Answer } from "./quality";

export type Fields = Record<string, unknown>;
export type SaveState = "saved" | "saving" | "failed";

// Autosave for the assessment form and its readiness measurement (which has answers only): one request at a time, because two at once would refuse each other as edits of the
// same record. What changes meanwhile waits and goes out together. A dropped connection keeps the changes for another
// try; a refusal drops them, since sending the same thing again would be refused again.
export function saveQueue<T, A extends { position: number } = Answer>({ send, onSaved, onRefused, onState, wait = 600 }: {
  send: { answers: (items: A[]) => Promise<ApiResult<T>>; fields?: (fields: Fields) => Promise<ApiResult<T>> };
  onSaved: (data: T) => void;
  onRefused: (result: ApiResult<T>) => void;
  onState: (state: SaveState) => void;
  wait?: number;
}) {
  const pending: { answers: Map<number, A>; fields: Fields } = { answers: new Map(), fields: {} };
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running: Promise<boolean> | null = null;
  const waiting = () => pending.answers.size > 0 || Object.keys(pending.fields).length > 0;

  async function drain() {
    let refused = false;
    while (waiting()) {
      const answers = [...pending.answers.values()], fields = pending.fields;
      const sendAnswers = answers.length > 0;
      if (sendAnswers) pending.answers = new Map();
      else pending.fields = {};
      const result = sendAnswers ? await send.answers(answers) : await send.fields!(fields);
      if (result.success && result.data) {
        onSaved(result.data);
      } else if (result.statusCode === 0 || result.statusCode >= 500) {
        // Put them back under whatever was typed since.
        if (sendAnswers) pending.answers = new Map([...answers.map((x) => [x.position, x] as const), ...pending.answers]);
        else pending.fields = { ...fields, ...pending.fields };
        onState("failed");
        return false;
      } else {
        refused = true;
        onRefused(result);
      }
    }
    onState(refused ? "failed" : "saved");
    return !refused;
  }

  // True when everything typed so far is on the server.
  async function flush(): Promise<boolean> {
    clearTimeout(timer);
    if (running) await running;
    if (!waiting()) return true;
    onState("saving");
    running ??= drain().finally(() => { running = null; });
    return running;
  }
  const later = () => { clearTimeout(timer); onState("saving"); timer = setTimeout(() => void flush(), wait); };
  return {
    answer(items: A[]) { for (const x of items) pending.answers.set(x.position, x); later(); },
    edit(fields: Fields) { if (Object.keys(fields).length === 0) return; Object.assign(pending.fields, fields); later(); },
    flush,
    waiting: () => waiting() || running !== null,
  };
}
