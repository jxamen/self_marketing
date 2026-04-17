/** hex 색상을 percent 만큼 밝게/어둡게 (음수=어둡게, 양수=밝게) */
export function shade(hex: string, pct: number): string {
    const m = /^#([0-9a-fA-F]{6})$/.exec(hex);
    if (!m) return hex;
    const num = parseInt(m[1], 16);
    let r = (num >> 16) & 0xff, g = (num >> 8) & 0xff, b = num & 0xff;
    const f = pct / 100;
    r = Math.max(0, Math.min(255, Math.round(r + (f >= 0 ? (255 - r) * f : r * f))));
    g = Math.max(0, Math.min(255, Math.round(g + (f >= 0 ? (255 - g) * f : g * f))));
    b = Math.max(0, Math.min(255, Math.round(b + (f >= 0 ? (255 - b) * f : b * f))));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}
