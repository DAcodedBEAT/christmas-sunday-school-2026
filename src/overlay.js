export function element(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

export function createToggle(overlay) {
  let open = false;
  return {
    toggle() {
      open = !open;
      overlay.hidden = !open;
      return open;
    },
    close() {
      open = false;
      overlay.hidden = true;
    },
    isOpen: () => open,
  };
}
