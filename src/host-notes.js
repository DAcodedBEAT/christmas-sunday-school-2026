import { MORE_BIBLE_HEADING, OWN_WORDS_HEADING } from "./host-script.js";

const MORE_TO_READ_HEADINGS = [
  OWN_WORDS_HEADING,
  MORE_BIBLE_HEADING,
  "Also in the story, if there is time",
  "Optional: just for fun, no points",
];

const isMore = ({ heading, questions }) =>
  MORE_TO_READ_HEADINGS.includes(heading) || Boolean(questions);

const readingsThat = (section, optional) =>
  (section.readings ?? []).filter((part) => Boolean(part.optional) === optional);

export function splitScript(script, onScreenReading) {
  const shown = script.map((section) => ({
    ...section,
    readings: (section.readings ?? []).filter((part) => part.text !== onScreenReading?.text),
  }));
  const more = shown.filter(isMore);
  const regular = shown.filter((section) => !isMore(section));
  const visible = regular
    .map((section) => ({ ...section, readings: readingsThat(section, false) }))
    .filter((section) => section.lines?.length || section.readings.length);
  const extraReadings = regular
    .map(({ heading, ...section }) => ({
      heading: `${heading}: optional parts`,
      readings: readingsThat(section, true),
    }))
    .filter((section) => section.readings.length);
  return { visible, more: [...extraReadings, ...more] };
}
