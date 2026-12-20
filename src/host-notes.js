const MORE_TO_READ_HEADINGS = [
  "Ask the older kids and adults",
  "Do with the little ones",
  "Also in the story, if there is time",
  "Optional: just for fun, no points",
];

const isMore = ({ heading, questions }) =>
  MORE_TO_READ_HEADINGS.includes(heading) || Boolean(questions);

export function splitScript(script, onScreenReading) {
  const trimmed = script.map((section) => ({
    ...section,
    readings: (section.readings ?? []).filter((part) => part.text !== onScreenReading?.text),
  }));
  const more = trimmed.filter(isMore);
  const extraReadings = trimmed
    .filter((section) => !isMore(section) && section.readings.length)
    .map(({ heading, readings }) => ({ heading, readings }));
  const visible = trimmed.filter((section) => !isMore(section) && section.lines?.length);
  return {
    visible: visible.map((section) => ({ ...section, readings: [] })),
    more: [...extraReadings, ...more],
  };
}
