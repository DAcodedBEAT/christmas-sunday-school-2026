import { createToggle, element, setText } from "./overlay.js";

const TITLE = "Debug";
const PICKER_HEADING = "Jump to a card: Up and Down pick, Enter jumps";
const CLOSE_HELP =
  "Shift+D closes this. Shift+L changes difficulty. R restarts. C copies a report.";

function picker(entries) {
  const list = element("ol", "debug-picker");
  const items = entries.map(({ label }) => element("li", "debug-entry", label));
  list.append(...items);
  return { list, items };
}

function lines(count, className) {
  return Array.from({ length: count }, () => element("p", className));
}

function build(overlay, entries, stateLineCount) {
  const { list, items } = picker(entries);
  const stateLines = lines(stateLineCount, "debug-line");
  const controlLines = lines(3, "debug-line debug-control");
  const columns = element("div", "pf-columns debug-columns");
  const live = element("div", "pf-row debug-box");
  live.append(...stateLines);
  const controls = element("div", "pf-row debug-box");
  controls.append(...controlLines);
  columns.append(live, controls);
  overlay.replaceChildren(
    element("h2", "pf-title", TITLE),
    element("p", "pf-help", PICKER_HEADING),
    list,
    columns,
    element("p", "pf-help", CLOSE_HELP),
  );
  return { items, stateLines, controlLines };
}

export function createDebugView(doc, entries, stateLineCount) {
  const overlay = doc.querySelector("#debug");
  const toggle = createToggle(overlay);
  const built = build(overlay, entries, stateLineCount);

  function showPicker(highlight, current) {
    built.items.forEach((item, index) => {
      item.classList.toggle("highlighted", index === highlight);
      item.classList.toggle("current", index === current);
    });
  }

  function show({ highlight, current, stateLines, controlLines }) {
    showPicker(highlight, current);
    stateLines.forEach((text, index) => setText(built.stateLines[index], text));
    controlLines.forEach((text, index) => setText(built.controlLines[index], text));
  }

  return { toggle: toggle.toggle, close: toggle.close, isOpen: toggle.isOpen, show };
}
