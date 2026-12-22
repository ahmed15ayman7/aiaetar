import { describe, expect, it, vi } from "vitest";

import type { ApiResult } from "@/lib/api";
import type { Answer } from "@/lib/quality";
import { saveQueue, type SaveState } from "@/lib/save-queue";

const ok: ApiResult<string> = { success: true, statusCode: 200, data: "saved" };

function setup(answers: (items: Answer[]) => Promise<ApiResult<string>>, fields = vi.fn(async () => ok)) {
  const states: SaveState[] = [];
  const refused = vi.fn();
  const queue = saveQueue<string>({ send: { answers, fields }, onSaved: () => {}, onRefused: refused, onState: (s) => states.push(s), wait: 60_000 });
  return { queue, states, refused, fields };
}

describe("the assessment's autosave", () => {
  it("never has two requests in the air, and sends what changed meanwhile next", async () => {
    let open = 0, most = 0;
    const sent: Answer[][] = [];
    const { queue, fields } = setup(async (items) => {
      most = Math.max(most, ++open);
      sent.push(items);
      if (sent.length === 1) queue.answer([{ position: 1, result: "Unmet" }]);
      await Promise.resolve();
      open--;
      return ok;
    });
    queue.answer([{ position: 1, result: "Met" }, { position: 2, result: "Met" }]);
    queue.edit({ owner: "A" });
    expect(await Promise.all([queue.flush(), queue.flush()])).toEqual([true, true]);
    expect(most).toBe(1);
    expect(sent.map((x) => x.map((y) => y.result))).toEqual([["Met", "Met"], ["Unmet"]]);
    expect(fields).toHaveBeenCalledWith({ owner: "A" });
    expect(queue.waiting()).toBe(false);
  });

  it("keeps the changes when the connection drops, and the retry sends the newest", async () => {
    const results: ApiResult<string>[] = [{ success: false, statusCode: 0 }, ok];
    const answers = vi.fn(async (items: Answer[]) => { void items; return results.shift()!; });
    const { queue, states } = setup(answers);
    queue.answer([{ position: 3, result: "Met" }, { position: 4, result: "Met" }]);
    expect(await queue.flush()).toBe(false);
    expect(queue.waiting()).toBe(true);
    queue.answer([{ position: 3, result: "Partial" }]);
    expect(await queue.flush()).toBe(true);
    expect(answers.mock.lastCall![0]).toEqual([{ position: 3, result: "Partial" }, { position: 4, result: "Met" }]);
    expect(states.at(-1)).toBe("saved");
  });

  it("drops a refused change instead of sending it forever", async () => {
    const answers = vi.fn(async () => ({ success: false, statusCode: 409 }) as ApiResult<string>);
    const { queue, refused } = setup(answers);
    queue.answer([{ position: 5, result: "Met" }]);
    expect(await queue.flush()).toBe(false);
    expect(refused).toHaveBeenCalledOnce();
    expect(await queue.flush()).toBe(true);
    expect(answers).toHaveBeenCalledOnce();
  });
});
