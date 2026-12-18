const HALF = 0.5;

export function rect(left, top, width, height) {
  return (x, y) => x >= left && x < left + width && y >= top && y < top + height;
}

export function ellipse(centerX, centerY, radiusX, radiusY) {
  return (x, y) =>
    ((x + HALF - centerX) / radiusX) ** 2 + ((y + HALF - centerY) / radiusY) ** 2 <= 1;
}

function crossesToTheRight(x, y, [fromX, fromY], [toX, toY]) {
  if (fromY > y === toY > y) return false;
  return x < fromX + ((y - fromY) / (toY - fromY)) * (toX - fromX);
}

export function polygon(points) {
  return (x, y) => {
    const crossings = points.filter((point, index) =>
      crossesToTheRight(x + HALF, y + HALF, point, points[(index + 1) % points.length]),
    );
    return crossings.length % 2 === 1;
  };
}

export function ridge(points) {
  return (x) => {
    const next = points.findIndex(([pointX]) => pointX >= x);
    if (next <= 0) return points.at(next)[1];
    const [fromX, fromY] = points[next - 1];
    const [toX, toY] = points[next];
    return fromY + ((x - fromX) / (toX - fromX)) * (toY - fromY);
  };
}

export function below(heightAt) {
  return (x, y) => y >= heightAt(x);
}

export function both(first, second) {
  return (x, y) => first(x, y) && second(x, y);
}

export function pointedArch({ width, height, radius }) {
  const springY = Math.sqrt(radius ** 2 - (radius - width / 2) ** 2);
  const underLeftArc = ellipse(radius, springY, radius, radius);
  const underRightArc = ellipse(width - radius, springY, radius, radius);
  const body = rect(0, springY, width, height - springY);
  return (x, y) => body(x, y) || (y < springY && underLeftArc(x, y) && underRightArc(x, y));
}
