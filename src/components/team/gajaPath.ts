const smooth = (t: number) => t * t * (3 - 2 * t);

export function measurePath(size: number) {
  const help = document.querySelector('[aria-label^="Official TRACES helpline"]')?.getBoundingClientRect();
  const dock = document.querySelector('nav[aria-label="Primary bottom navigation"], nav[aria-label="Primary navigation toggle"]')?.getBoundingClientRect();
  const width = document.documentElement.clientWidth;
  const left = help?.right ?? 0;
  const right = dock?.left ?? width;
  const low = help ? innerHeight - help.top : 0;
  const high = dock ? innerHeight - dock.top : 0;
  return { size, left, right, low, high, end: Math.max(0, width - size) };
}

// Sample the same trajectory in both directions. A full foot span clears
// the ledge before descending. Narrow gaps are crossed in one short hop.
export function footing(path: ReturnType<typeof measurePath>, x: number) {
  const { size, left, right, low, high, end } = path;
  const center = x + size / 2;
  const gap = right - left;
  if (gap < size * 1.45) {
    const start = Math.max(size / 2, left - size * 0.35);
    const finish = Math.min(end + size / 2, right + size * 0.7);
    const t = Math.min(1, Math.max(0, (center - start) / Math.max(1, finish - start)));
    const arc = Math.sin(Math.PI * t);
    return { height: low + (high - low) * smooth(t) + size * 0.36 * arc * arc,
      flight: smooth(Math.min(1, arc * 1.6)) };
  }
  const nearLeft = center < (left + right) / 2;
  const edge = nearLeft ? left : right;
  const ledge = nearLeft ? low : high;
  const distance = nearLeft ? center - edge : edge - center;
  const run = Math.min(size * 1.35, gap * 0.46);
  const landing = Math.min(size * 0.32, Math.max(0, (nearLeft ? left : end + size - right) - size / 2));
  if (!ledge || distance >= run) return { height: 0, flight: 0 };
  if (distance <= -landing) return { height: ledge, flight: 0 };
  const t = (run - distance) / (run + landing);
  const arc = Math.sin(Math.PI * t);
  const clearance = smooth(Math.min(1, (run - distance) / (run - size * 0.43)));
  return { height: ledge * clearance + size * 0.33 * arc * arc,
    flight: smooth(Math.min(1, arc * 1.65)) };
}
