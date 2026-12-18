export function createGrid(width, height, fill = null) {
  return { width, height, cells: Array.from({ length: width * height }, () => fill) };
}

export function isInside({ width, height }, x, y) {
  return x >= 0 && y >= 0 && x < width && y < height;
}

export function cellAt(grid, x, y) {
  return isInside(grid, x, y) ? grid.cells[y * grid.width + x] : null;
}

export function setCell(grid, x, y, color) {
  if (isInside(grid, x, y)) grid.cells[y * grid.width + x] = color;
}

export function forEachCell(grid, visit) {
  for (let y = 0; y < grid.height; y += 1) {
    for (let x = 0; x < grid.width; x += 1) visit(x, y, grid.cells[y * grid.width + x]);
  }
}

export function mapCells(grid, change) {
  return { ...grid, cells: grid.cells.map(change) };
}

export function stamp(onto, piece, left, top) {
  forEachCell(piece, (x, y, color) => {
    if (color !== null) setCell(onto, left + x, top + y, color);
  });
}

export function flipped(grid) {
  const mirrored = createGrid(grid.width, grid.height);
  forEachCell(grid, (x, y, color) => setCell(mirrored, grid.width - 1 - x, y, color));
  return mirrored;
}
