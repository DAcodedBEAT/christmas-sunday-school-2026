import { PLAYER_KEY_PANES } from "./preflight.js";

const PLAYER_NAMES = ["Gold", "Blue"];
const PLAYER_CLASSES = ["gold", "blue"];
const SHOUT_BAR_HELP = "Full bar is loud enough to count as a shout.";
const VERDICT_TITLE = "Pre-flight check";
const CLOSE_HELP = "P closes this. M asks for the microphone. T plays a test chime.";
const LEFT_COLUMN_IDS = ["keyboard", "joycon-gold", "joycon-blue", "gamepad-gold", "gamepad-blue"];

function element(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

function bar(label) {
  const track = element("span", "pf-bar");
  track.append(element("span", "pf-bar-fill"));
  const wrapper = element("span", "pf-meter");
  wrapper.append(element("span", "pf-meter-label", label), track);
  return { wrapper, fill: track.firstChild };
}

function keyPanes(player) {
  const panes = PLAYER_KEY_PANES[player].map(({ code, label }) => {
    const pane = element("span", `pf-key ${PLAYER_CLASSES[player]}`, label);
    return [code, pane];
  });
  const group = element("span", "pf-keys");
  group.append(
    element("span", "pf-keys-name", PLAYER_NAMES[player]),
    ...panes.map(([, pane]) => pane),
  );
  return { group, panes };
}

function liveWidgets(id) {
  const widgets = { nodes: [], keyPanes: [], bars: {} };
  if (id === "keyboard") {
    const built = [0, 1].map(keyPanes);
    widgets.nodes = built.map(({ group }) => group);
    widgets.keyPanes = built.flatMap(({ panes }) => panes);
  } else if (id.startsWith("joycon-")) {
    const shake = bar("Shake");
    const tilt = bar("Tilt");
    widgets.nodes = [shake.wrapper, tilt.wrapper];
    widgets.bars = { shake: shake.fill, tilt: tilt.fill };
  } else if (id === "microphone") {
    const level = bar("Loudness");
    widgets.nodes = [level.wrapper, element("span", "pf-note", SHOUT_BAR_HELP)];
    widgets.bars = { level: level.fill };
  }
  return widgets;
}

function buildRow(id) {
  const node = element("div", "pf-row");
  const label = element("span", "pf-label");
  const status = element("span", "pf-status");
  const advice = element("p", "pf-advice");
  const widgets = liveWidgets(id);
  const live = element("div", "pf-live");
  live.append(...widgets.nodes);
  node.append(element("div", "pf-head"), advice);
  if (!id.startsWith("joycon-")) node.append(live);
  const head = node.firstChild;
  head.append(label);
  if (id.startsWith("joycon-")) head.append(live);
  head.append(status);
  return { node, label, status, advice, ...widgets };
}

function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

function setShare(fill, share) {
  fill.style.width = `${Math.round(Math.min(1, Math.max(0, share)) * 100)}%`;
}

export function createPreflightView(root) {
  const overlay = root.querySelector("#preflight");
  let built = null;

  function build(rows) {
    const left = element("div", "pf-column");
    const right = element("div", "pf-column");
    const verdict = element("p", "pf-verdict");
    const rowViews = Object.fromEntries(rows.map(({ id }) => [id, buildRow(id)]));
    rows.forEach(({ id }) =>
      (LEFT_COLUMN_IDS.includes(id) ? left : right).append(rowViews[id].node),
    );
    const columns = element("div", "pf-columns");
    columns.append(left, right);
    overlay.replaceChildren(
      element("h2", "pf-title", VERDICT_TITLE),
      columns,
      verdict,
      element("p", "pf-help", CLOSE_HELP),
    );
    return { rowViews, verdict };
  }

  function showRow(view, row) {
    setText(view.label, row.label);
    setText(view.status, row.status);
    view.status.dataset.status = row.status;
    setText(view.advice, row.advice);
  }

  function showLive(views, { keysSeen, inputs, loudness }) {
    views.keyboard.keyPanes.forEach(([code, pane]) =>
      pane.classList.toggle("lit", keysSeen.has(code)),
    );
    PLAYER_CLASSES.forEach((name, player) => {
      const { shake, tilt } = views[`joycon-${name}`].bars;
      setShare(shake, inputs[player].energy);
      setShare(tilt, (inputs[player].x + 1) / 2);
    });
    setShare(views.microphone.bars.level, loudness);
  }

  function show(report, live) {
    built ??= build(report.rows);
    report.rows.forEach((row) => showRow(built.rowViews[row.id], row));
    setText(built.verdict, report.verdict);
    built.verdict.dataset.ready = String(report.verdict.startsWith("READY"));
    showLive(built.rowViews, live);
  }

  return { setOpen: (open) => (overlay.hidden = !open), show };
}
