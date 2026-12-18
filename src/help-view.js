import { HOST_KEY_GROUPS, PLAYER_KEY_GROUPS, TROUBLES } from "./help.js";
import { createToggle, element } from "./overlay.js";
import { withBrowserModifier } from "./host-keys.js";

const HELP_KEY = "KeyH";
const TITLE = "Help";
const CLOSE_HELP =
  "H closes this. The game keeps running underneath, and every host key still works.";

function keyRow(name, keys, className = "") {
  const row = element("p", `help-key-row ${className}`);
  row.append(element("span", "help-key-name", name), element("span", "help-keys", keys));
  return row;
}

function column(heading, rows) {
  const block = element("div", "pf-column help-column");
  block.append(element("h3", "help-heading", heading), ...rows);
  return block;
}

function troubleRow({ trouble, fix }) {
  const row = element("div", "pf-row help-trouble");
  row.append(element("p", "help-trouble-name", trouble), element("p", "pf-advice", fix));
  return row;
}

function hostKeysColumn() {
  return column("Host keys", [
    ...HOST_KEY_GROUPS.map(({ name, keys }) => keyRow(name, keys)),
    element("h3", "help-heading", "Players"),
    ...PLAYER_KEY_GROUPS.map(({ name, keys }) => keyRow(name, keys, name.toLowerCase())),
  ]);
}

function build(overlay) {
  const columns = element("div", "pf-columns");
  columns.append(hostKeysColumn(), column("If something goes wrong", TROUBLES.map(troubleRow)));
  overlay.replaceChildren(
    element("h2", "pf-title", TITLE),
    columns,
    element("p", "pf-help", CLOSE_HELP),
  );
}

export function createHelpScreen({ target, doc }) {
  const overlay = doc.querySelector("#help");
  const toggle = createToggle(overlay);
  build(overlay);
  target.addEventListener("keydown", (event) => {
    if (event.code === HELP_KEY && !event.repeat && !withBrowserModifier(event)) toggle.toggle();
  });
  return { isOpen: toggle.isOpen };
}
