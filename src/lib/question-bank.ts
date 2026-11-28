export type BankQuestion = {
  id?: string;
  subject: "Biology" | "Chemistry" | "Physics" | "Mathematics";
  topic: string;
  round: "Fundamentals" | "Speed Race" | "Problem of the Day" | "True / False" | "Riddles";
  level: "Foundation" | "Intermediate" | "Advanced";
  prompt: string;
  answer: string;
  explanation?: string;
  options?: string[];
  clues?: string[];
  hint?: string;
  source?: string;
};

const subjects = new Set(["Biology", "Chemistry", "Physics", "Mathematics"]);
const rounds = new Set(["Fundamentals", "Speed Race", "Problem of the Day", "True / False", "Riddles"]);
const levels = new Set(["Foundation", "Intermediate", "Advanced"]);
const nonEmpty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

export function validateImportedQuestionBank(
  raw: unknown,
  existingIds: string[],
  makeId: () => string
): { ok: true; questions: BankQuestion[] } | { ok: false; error: string } {
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, error: "The file must contain a non-empty question array." };
  if (raw.length > 5000) return { ok: false, error: "The file contains more than 5,000 questions. Split it into smaller banks." };

  const usedIds = new Set(existingIds);
  const questions: BankQuestion[] = [];

  for (let index = 0; index < raw.length; index++) {
    const item = raw[index];
    const label = "Question " + (index + 1);
    if (!item || typeof item !== "object" || Array.isArray(item)) return { ok: false, error: label + " must be an object." };

    const q = item as Record<string, unknown>;
    if (!subjects.has(String(q.subject))) return { ok: false, error: label + " has an unsupported subject." };
    if (!rounds.has(String(q.round))) return { ok: false, error: label + " has an unsupported round." };
    if (!levels.has(String(q.level))) return { ok: false, error: label + " has an unsupported difficulty." };
    if (!nonEmpty(q.topic) || !nonEmpty(q.prompt) || !nonEmpty(q.answer)) return { ok: false, error: label + " is missing its topic, prompt, or answer." };
    if (q.explanation !== undefined && typeof q.explanation !== "string") return { ok: false, error: label + " has an invalid explanation." };
    if (q.hint !== undefined && typeof q.hint !== "string") return { ok: false, error: label + " has an invalid hint." };
    if (q.source !== undefined && typeof q.source !== "string") return { ok: false, error: label + " has an invalid source." };
    if (q.options !== undefined && (!Array.isArray(q.options) || q.options.length < 2 || q.options.length > 6 || !q.options.every(nonEmpty))) {
      return { ok: false, error: label + " must have between 2 and 6 non-empty answer options." };
    }
    if (q.clues !== undefined && (!Array.isArray(q.clues) || q.clues.length < 2 || q.clues.length > 8 || !q.clues.every(nonEmpty))) {
      return { ok: false, error: label + " must have between 2 and 8 non-empty clues." };
    }
    if (q.round === "Riddles" && (!Array.isArray(q.clues) || q.clues.length < 2)) return { ok: false, error: label + " is a riddle and needs at least 2 clues." };
    if (q.options !== undefined && q.clues !== undefined) return { ok: false, error: label + " cannot be both multiple-choice and a clue riddle." };

    let id = nonEmpty(q.id) && !usedIds.has(q.id) ? q.id : makeId();
    while (usedIds.has(id)) id = makeId();
    usedIds.add(id);
    questions.push({
      id,
      subject: q.subject as BankQuestion["subject"],
      topic: q.topic.trim(),
      round: q.round as BankQuestion["round"],
      level: q.level as BankQuestion["level"],
      prompt: q.prompt.trim(),
      answer: q.answer.trim(),
      explanation: typeof q.explanation === "string" ? q.explanation.trim() : "",
      ...(Array.isArray(q.options) ? { options: q.options.map(value => value.trim()) } : {}),
      ...(Array.isArray(q.clues) ? { clues: q.clues.map(value => value.trim()) } : {}),
      ...(typeof q.hint === "string" ? { hint: q.hint.trim() } : {}),
      source: typeof q.source === "string" && q.source.trim() ? q.source.trim() : "Imported question; source not supplied."
    });
  }

  return { ok: true, questions };
}
