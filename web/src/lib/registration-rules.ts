import * as rules from "./rules";

export type RegistrationQuestion = {
  id: string;
  label: string;
  type: "Text" | "LongText" | "Choice" | "Number" | "Date";
  required: boolean;
  options: string[];
};

// backend RegistrationService.AnswerError: the same limits, so the form refuses what the system would.
export function answerError(question: RegistrationQuestion, value: string | undefined): rules.RuleError {
  return rules.first(
    question.required ? rules.required(value) : null,
    rules.maxLength(value, question.type === "LongText" ? 1500 : 300),
  );
}
