// Judging reference used by the AI judge. Update every season from the official
// FIRST Tech Challenge Competition Manual (Awards section) and Judging Question Bank.
export const SEASON_NOTE = "Award list based on the 2025-26 Competition Manual. Check it against the current season's manual.";

export const AWARDS = ["Inspire", "Think", "Connect", "Reach", "Sustain", "Innovate", "Control", "Design"] as const;

export const PRESENTATION_SECONDS = 300; // teams may present uninterrupted for up to 5 minutes
export const PORTFOLIO_PAGE_LIMIT = 15; // judges consider 15 pages of content plus a cover

export const PORTFOLIO_AREAS = [
  ["process", "Engineering process"],
  ["technical", "Technical depth"],
  ["innovation", "Innovation"],
  ["outreach", "Outreach & impact"],
  ["control", "Control & software"],
  ["structure", "Structure & clarity"],
] as const;

export const REPORT_AREAS = [
  ["structure", "Structure"],
  ["technical", "Technical"],
  ["process", "Process"],
  ["outreach", "Outreach"],
  ["answers", "Answers"],
  ["delivery", "Delivery"],
] as const;

export const FALLBACK_QUESTIONS = [
  { question: "Can you describe your team's brainstorming process for the robot this season?", award: "Think" },
  { question: "How did your team decide which parts of the robot needed to be improved, and what data did you use?", award: "Design" },
  { question: "What does your robot do on its own in autonomous, and which sensors make that reliable?", award: "Control" },
  { question: "Tell us about one idea you tried that you have not seen elsewhere. Why did you choose it?", award: "Innovate" },
  { question: "Who outside your team have you learned from this season, and what changed because of it?", award: "Connect" },
  { question: "How do you introduce new people to FIRST, and how do you know it worked?", award: "Reach" },
  { question: "How will your team keep going when your senior members graduate?", award: "Sustain" },
];
