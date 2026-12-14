/**
 * Joins multi-word place names, and "Red Rose", with non-breaking spaces, so a
 * heading never ends a line on "St." or "Lakewood" and starts the next with the
 * rest. Used on headings only; body copy may wrap anywhere.
 */
const NAMES = ["St. Petersburg", "North Port", "Port Charlotte", "Lakewood Ranch", "Tampa Bay", "Red Rose"];

export function keepTogether(text: string): string {
  return NAMES.reduce((out, name) => out.split(name).join(name.replace(/ /g, " ")), text);
}
