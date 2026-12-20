import { describe, expect, it } from "vitest";

import { handoffMessage } from "@/components/assistant/handoff";

const labels = { transcript: "Conversation", visitor: "Visitor", assistant: "Assistant" };

describe("handoffMessage", () => {
  it("puts the note first and the conversation after it", () => {
    const message = handoffMessage(" Call me after 5 ", [
      { role: "user", content: "How can I pay?" },
      { role: "assistant", content: "By InstaPay." },
    ], labels);
    expect(message).toBe("Call me after 5\n\n— Conversation —\nVisitor: How can I pay?\nAssistant: By InstaPay.");
  });

  it("drops the oldest turns to stay under the system's cap", () => {
    const turns = Array.from({ length: 12 }, (_, i) => ({ role: "user" as const, content: `${i}`.padEnd(900, "x") }));
    const message = handoffMessage("note", turns, labels);
    expect(message.length).toBeLessThanOrEqual(4000);
    expect(message.startsWith("note")).toBe(true);
    expect(message).toContain("Visitor: 11");
    expect(message).not.toContain("Visitor: 0x");
  });

  it("is the note alone when there is no conversation", () => {
    expect(handoffMessage("hello", [], labels)).toBe("hello");
  });
});
