const SAY = "Say";
const READ = "Read aloud (NIV)";
const ROOM = "The room says";
const TIP = "Tip";

const OPEN_BY_PHASE = {
  telling: [SAY, READ],
  shout: [ROOM],
  shouted: [ROOM],
  howTo: [SAY, TIP],
  countdown: [TIP],
  playing: [TIP],
  stuck: [SAY, TIP],
  result: [],
  ask: [SAY],
  reveal: [SAY],
};

export function isOpenFor(heading, phase, headings) {
  const rule = OPEN_BY_PHASE[phase];
  if (!rule) return true;
  const wanted = rule.filter((each) => headings.includes(each));
  if (!rule.length) return false;
  return wanted.length ? wanted.includes(heading) : heading === headings[0];
}
