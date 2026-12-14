/*
 * Words people use for the same job, in English, Sinhala and Tamil. A search
 * for any member also matches the others (Phase 3 query builder). Keep each
 * group to one meaning; add spellings people actually type, including
 * common English words written in Sinhala or Tamil script.
 */

export const SYNONYM_GROUPS: readonly (readonly string[])[] = [
  ["driver", "chauffeur", "රියදුරු", "ඩ්‍රයිවර්", "ஓட்டுநர்", "சாரதி"],
  ["cashier", "billing", "billing clerk", "කැෂියර්", "காசாளர்"],
  ["part time", "parttime", "අර්ධකාලීන", "பகுதி நேர"],
  ["full time", "fulltime", "පූර්ණකාලීන", "முழு நேர"],
  ["work from home", "remote", "wfh", "online job"],
  ["internship", "intern", "trainee"],
  ["accountant", "accounts", "bookkeeper", "ගණකාධිකාරී", "கணக்காளர்"],
  ["teacher", "tutor", "ගුරු", "ගුරුවරයා", "ஆசிரியர்"],
  ["security", "security guard", "security officer", "ආරක්ෂක", "பாதுகாப்பு"],
  ["nurse", "හෙද", "හෙදිය", "செவிலியர்"],
  ["cook", "chef", "කෝකි", "சமையல்காரர்"],
  ["waiter", "steward", "server"],
  ["receptionist", "front office", "front desk"],
  ["sales", "salesman", "sales rep", "sales representative", "අලෙවි", "விற்பனை"],
  ["delivery", "rider", "delivery rider", "courier"],
  ["labourer", "laborer", "helper", "labour", "labor"],
  ["housemaid", "house maid", "maid", "domestic helper", "ගෘහ සේවිකා", "வீட்டுப் பணிப்பெண்"],
  ["software", "developer", "programmer", "software engineer"],
  ["data entry", "typist", "data entry operator"],
];

// Lowercase, Unicode NFC, hyphens and repeated spaces folded to one space.
// Zero-width joiners stay: Sinhala needs them (e.g. "ඩ්‍රයිවර්").
export function normalizeTerm(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[-_/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const GROUPS = SYNONYM_GROUPS.map((g) => g.map(normalizeTerm));

// For each synonym phrase found in the query: the phrase and its
// alternatives. "part-time driver" -> part time [...], driver [...].
export function expandSynonyms(
  query: string,
): { phrase: string; alternatives: string[] }[] {
  const q = ` ${normalizeTerm(query)} `;
  const found: { phrase: string; alternatives: string[] }[] = [];
  for (const group of GROUPS) {
    // Longest member first, so "delivery rider" wins over "rider".
    const hit = [...group]
      .sort((a, b) => b.length - a.length)
      .find((term) => q.includes(` ${term} `));
    if (hit)
      found.push({ phrase: hit, alternatives: group.filter((t) => t !== hit) });
  }
  return found;
}
