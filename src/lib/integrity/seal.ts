type Point = readonly [number, number];
const STEPS = 360;
const BANDS = [0.85, 0.63, 0.42, 0.22] as const;

/**
 * A rosette of fine lines, as on banknotes and share certificates, drawn from the 32 bytes of a digest. The same file always gives the same rosette,
 * and one changed letter gives another one. It helps the eye. The proof is the digest.
 * Every line is closed and lies in a circle with the radius 1.
 */
export function rosette(digest: string): Point[][] {
  const bytes = (digest.match(/../g) ?? []).map((pair) => Number.parseInt(pair, 16));
  return BANDS.flatMap((base, band) => {
    const [petals = 0, copies = 0, wide = 0, fine = 0, turn = 0, twist = 0, lean = 0, last = 0] = bytes.slice(band * 8, band * 8 + 8);
    const count = 5 + (petals % 12);
    const lines = 3 + (copies % 4);
    const swing = 0.045 + (wide / 255) * 0.07;
    const ripple = 0.01 + (fine / 255) * 0.03;
    const start = (turn / 255) * Math.PI * 2;
    const offset = ((twist + last) / 510) * Math.PI * 2;
    return Array.from({ length: lines }, (_, line) => {
      const shift = start + (line / lines) * Math.PI * 2;
      return Array.from({ length: STEPS }, (_, step): Point => {
        const angle = (step / STEPS) * Math.PI * 2;
        const radius = base + swing * Math.cos(count * angle + shift) + ripple * Math.cos(2 * count * angle + offset + (lean / 255) * line);
        return [radius * Math.cos(angle), radius * Math.sin(angle)];
      });
    });
  });
}
