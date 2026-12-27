export interface Vector { x: number; y: number }
export interface Swimmer extends Vector { vx: number; vy: number; phase: number; size: number; color: string }

/** Small bounded, frame-rate-independent schooling simulation in scene coordinates. */
export function stepSchool(fish: Swimmer[], dt: number, time: number): void {
    const step = Math.max(0, Math.min(dt, 0.05));
    for (const f of fish) {
        let ax = Math.sin(time * 0.65 + f.phase) * 5;
        let ay = Math.cos(time * 0.8 + f.phase) * 4;
        if (f.x < 70) ax += (70 - f.x) * 0.35;
        if (f.x > 1130) ax -= (f.x - 1130) * 0.35;
        if (f.y < 90) ay += (90 - f.y) * 0.45;
        if (f.y > 320) ay -= (f.y - 320) * 0.45;
        for (const other of fish) {
            if (other === f) continue;
            const dx = f.x - other.x, dy = f.y - other.y;
            const d2 = dx * dx + dy * dy;
            if (d2 > 0 && d2 < 2500) { ax += dx / d2 * 150; ay += dy / d2 * 150; }
        }
        f.vx = (f.vx + ax * step) * Math.pow(0.998, step * 60);
        f.vy = (f.vy + ay * step) * Math.pow(0.985, step * 60);
        f.vx = Math.max(-35, Math.min(35, f.vx));
        f.vy = Math.max(-16, Math.min(16, f.vy));
        f.x += f.vx * step;
        f.y += f.vy * step;
        f.x = Math.max(0, Math.min(1200, f.x));
        f.y = Math.max(55, Math.min(355, f.y));
    }
}