/**
 * Client-configured sales question library (kitchen cabinet context).
 * Used by analysis prompt, DB shape, and Call detail UI.
 */
export const SALES_QUESTIONNAIRE = [
  {
    key: "q1",
    text: "Are you remodeling the entire kitchen or just replacing cabinets?",
  },
  {
    key: "q2",
    text: "Is this kitchen for your primary home or a rental property?",
  },
  {
    key: "q3",
    text: "What is the approximate size or layout of your kitchen?",
  },
  {
    key: "q4",
    text: "Are you planning to keep the same layout or redesign the kitchen?",
  },
  {
    key: "q5",
    text: "Do you have a preferred cabinet style (Shaker, flat panel, traditional)?",
  },
  {
    key: "q6",
    text: "Do you have a preferred cabinet color or finish?",
  },
  {
    key: "q7",
    text: "What budget range are you targeting for your kitchen cabinets?",
  },
  {
    key: "q8",
    text: "Would you like to schedule a design consultation or review designs?",
  },
  {
    key: "q9",
    text: "What are your thoughts about the design proposal we shared?",
  },
  {
    key: "q10",
    text: "Are you comparing quotes from other companies?",
  },
  {
    key: "q11",
    text: "What materials are the other companies offering?",
  },
  {
    key: "q12",
    text: "Would you like help reviewing the competitor quote?",
  },
  {
    key: "q13",
    text: "Are there any concerns about pricing or materials?",
  },
  {
    key: "q14",
    text: "Are you interested in additional features like soft-close drawers or organizers?",
  },
  {
    key: "q15",
    text: "Do you have any concerns about delivery timelines or installation?",
  },
];

export const QUESTIONNAIRE_KEYS = SALES_QUESTIONNAIRE.map((q) => q.key);

/** @returns {string} */
export function questionnaireResultsJsonShape() {
  return QUESTIONNAIRE_KEYS.map((k) => `    "${k}": boolean,`).join("\n");
}

/** @returns {string} */
export function questionnaireDefinitionsForPrompt() {
  return SALES_QUESTIONNAIRE.map(
    (q) => `- ${q.key}: ${q.text}`,
  ).join("\n");
}

/**
 * Normalize questionnaire booleans from model output.
 * @param {Record<string, unknown> | undefined} raw
 */
export function normalizeQuestionnaireResults(raw) {
  const out = raw && typeof raw === "object" ? raw : {};
  /** @type {Record<string, boolean>} */
  const questionnaireResults = {};
  for (const key of QUESTIONNAIRE_KEYS) {
    questionnaireResults[key] = Boolean(out[key]);
  }
  return questionnaireResults;
}
