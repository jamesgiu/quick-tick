import { useEffect, useRef } from "react";
import { stepSchool, Swimmer } from "./ambientPhysics";
import { SkyWeather } from "./weatherScene";

interface Particle { x: number; y: number; vx: number; vy: number; size: number; phase: number; life: number }
interface Props { scene: number; day: boolean; weather: SkyWeather }
const random = (min: number, max: number): number => min + Math.random() * (max - min);
const W = 1200, H = 400;

function makeParticle(): Particle {
    return { x: random(0, W), y: random(0, H), vx: random(-1, 1), vy: random(0.5, 1), size: random(0.8, 3.2), phase: random(0, Math.PI * 2), life: random(0, 1) };
}

function drawFish(ctx: CanvasRenderingContext2D, f: Swimmer, time: number): void {
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.vx > 0 ? -f.size : f.size, f.size);
    ctx.rotate(Math.max(-0.2, Math.min(0.2, f.vy / 55)));
    const tail = Math.sin(time * 7 + f.phase) * 4;
    ctx.fillStyle = f.color;
    ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(27, -12 + tail); ctx.lineTo(24, tail * 0.5); ctx.lineTo(27, 12 + tail); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.32; ctx.fillStyle = "#fff8df";
    ctx.beginPath(); ctx.ellipse(-3, -3, 10, 3, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.55; ctx.strokeStyle = "#675b54"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(-7, 0, 7, -1.1, 1.1); ctx.stroke();
    ctx.globalAlpha = 1; ctx.fillStyle = "#243f45"; ctx.beginPath(); ctx.arc(-13, -2, 1.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
}

function drawMeadow(ctx: CanvasRenderingContext2D, time: number, day: boolean): void {
    // Independent blades respond to a travelling gust, rather than moving as a single layer.
    for (let i = 0; i < 160; i++) {
        const x = (i * 97.31) % W, y = 344 + (i * 29 % 62);
        const height = 13 + (i * 13 % 34), wind = Math.sin(time * 1.1 + x * 0.009) * 7 + Math.sin(time * 0.35) * 5;
        ctx.strokeStyle = i % 3 === 0 ? (day ? "#c2d69a88" : "#8ca99388") : (day ? "#4d805c99" : "#2c594f99");
        ctx.lineWidth = 1 + i % 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + wind * 0.4, y - height * 0.5, x + wind, y - height); ctx.stroke();
        if (i % 13 === 0) { ctx.fillStyle = i % 2 ? "#f6dfb3" : "#e4b7a4"; ctx.beginPath(); ctx.arc(x + wind, y - height, 2.4, 0, 7); ctx.fill(); }
    }
}

function drawInsect(ctx: CanvasRenderingContext2D, p: Particle, time: number, day: boolean): void {
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(time * 2 + p.phase) * 0.15);
    const wing = 3 + Math.abs(Math.sin(time * 12 + p.phase)) * 6;
    ctx.fillStyle = day ? "#f4cf9fdd" : "#dadcc9cc"; ctx.strokeStyle = day ? "#a97973" : "#97a5a4"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(-wing * 0.65, 0, wing, 6, -0.5, 0, 7); ctx.ellipse(wing * 0.65, 0, wing, 6, 0.5, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#514a48"; ctx.fillRect(-1, -3, 2, 8); ctx.restore();
}

function render(ctx: CanvasRenderingContext2D, scene: number, day: boolean, weather: SkyWeather, particles: Particle[], fish: Swimmer[], time: number, dt: number): void {
    const wind = Math.sin(time * 0.31) * 6 + Math.sin(time * 0.9) * 3;
    if (scene === 0) {
        // Moving caustic threads and suspended particles give the water depth.
        ctx.save(); ctx.globalAlpha = day && weather === "clear" ? 0.13 : 0.05; ctx.strokeStyle = "#d2fff1"; ctx.lineWidth = 2;
        for (let i = 0; i < 16; i++) { ctx.beginPath(); for (let x = 0; x <= W; x += 20) { const y = 65 + i * 18 + Math.sin(x * 0.017 + time * 0.8 + i) * 5; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); } ctx.restore();
        for (const p of particles) {
            p.x += (Math.sin(time + p.phase) * 3 + wind * 0.2) * dt; p.y -= (5 + p.vy * 11) * dt;
            if (p.y < 50) { p.y = 380; p.x = random(0, W); }
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.strokeStyle = day ? "#d7f8e988" : "#b3eddf66"; ctx.lineWidth = 0.8; ctx.stroke();
            if (p.size > 2) { ctx.fillStyle = "#fff9"; ctx.fillRect(p.x - p.size * 0.4, p.y - p.size * 0.6, 1, 1); }
        }
        if (weather === "rain") {
            ctx.strokeStyle = "#d8fbef88"; ctx.lineWidth = 1;
            particles.slice(0, 24).forEach((p) => {
                const age = (time * 0.8 + p.phase) % 1;
                ctx.globalAlpha = (1 - age) * 0.65; ctx.beginPath(); ctx.ellipse(p.x, 44, 2 + age * 10, 0.7 + age * 2, 0, 0, 7); ctx.stroke();
            });
            ctx.globalAlpha = 1;
        }
        stepSchool(fish, dt, time); fish.forEach((f) => drawFish(ctx, f, time));
    } else if (scene === 1) {
        drawMeadow(ctx, time, day);
        particles.slice(0, 10).forEach((p) => {
            p.vx += Math.sin(time * 0.8 + p.phase) * dt * 5; p.vy += Math.cos(time * 1.1 + p.phase) * dt * 5;
            p.vx *= Math.pow(0.98, dt * 60); p.vy *= Math.pow(0.98, dt * 60);
            p.x += (p.vx + wind * 0.5) * dt; p.y += p.vy * dt;
            if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
            p.y = Math.max(80, Math.min(320, p.y)); drawInsect(ctx, p, time, day);
        });
        if (!day) particles.slice(10, 45).forEach((p) => { const glow = 0.15 + 0.7 * Math.pow(Math.max(0, Math.sin(time * 1.3 + p.phase)), 2); ctx.fillStyle = `rgba(236,245,143,${glow})`; ctx.beginPath(); ctx.arc(p.x + Math.sin(time + p.phase) * 5, p.y, p.size, 0, 7); ctx.fill(); });
        if (weather === "rain" || weather === "snow") particles.slice(45).forEach((p) => {
            const rain = weather === "rain";
            p.x += (wind + (rain ? -30 : 0)) * dt;
            p.y += (rain ? 160 + p.size * 35 : 12 + p.size * 7) * dt;
            if (p.y > 395) { p.y = -10; p.x = random(0, W); }
            if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
            if (rain) { ctx.strokeStyle = "#e0f6e888"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + p.size * 5); ctx.stroke(); }
            else { ctx.fillStyle = "#ffffffbb"; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.6, 0, 7); ctx.fill(); }
        });
    } else {
        // Window drops are clipped to the glass; warm dust and steam remain indoors.
        ctx.save(); ctx.beginPath(); ctx.moveTo(605, 42); ctx.lineTo(837, 42); ctx.quadraticCurveTo(937, 42, 937, 142); ctx.lineTo(937, 168); ctx.quadraticCurveTo(937, 268, 837, 268); ctx.lineTo(605, 268); ctx.quadraticCurveTo(505, 268, 505, 168); ctx.lineTo(505, 142); ctx.quadraticCurveTo(505, 42, 605, 42); ctx.closePath(); ctx.clip();
        if (weather === "rain" || weather === "snow") particles.slice(0, 65).forEach((p) => {
            p.y += (weather === "rain" ? 85 + p.size * 22 : 14 + p.size * 5) * dt; p.x += (wind + (weather === "rain" ? -12 : 0)) * dt;
            if (p.y > 275) { p.y = 30; p.x = random(500, 950); }
            ctx.strokeStyle = "#e9fff0aa"; ctx.fillStyle = "#fff9"; ctx.lineWidth = 1;
            if (weather === "rain") { ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 3, p.y + p.size * 5); ctx.stroke(); }
            else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.6, 0, 7); ctx.fill(); }
        }); ctx.restore();
        particles.slice(65, 100).forEach((p) => {
            p.x += (Math.sin(time + p.phase) * 2 + wind * 0.25) * dt; p.y -= p.vy * dt;
            if (p.y < 0) p.y = H;
            ctx.fillStyle = day ? "#fff4d080" : "#f3d9ae55"; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * 0.5, 0, 7); ctx.fill();
        });
        particles.slice(100, 120).forEach((p) => {
            p.life = (p.life + dt * 0.12) % 1;
            const x = 743 + Math.sin(time * 1.1 + p.phase) * (4 + p.life * 12);
            const y = 270 - p.life * 70;
            ctx.fillStyle = `rgba(255,244,220,${(1 - p.life) * 0.16})`; ctx.beginPath(); ctx.arc(x, y, 2 + p.life * 6, 0, 7); ctx.fill();
        });
    }
}

export default function AmbientCanvas({ scene, day, weather }: Props): JSX.Element {
    const ref = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const particles = Array.from({ length: 120 }, makeParticle);
        const colors = ["#eeb583", "#e7917b", "#bdd7b0", "#d6c6a6", "#edcf92"];
        const fish: Swimmer[] = Array.from({ length: 14 }, (_, i) => ({ x: random(70, 1130), y: random(90, 310), vx: random(-25, 25), vy: random(-4, 4), size: random(0.5, 1.1), phase: random(0, 7), color: colors[i % colors.length] }));
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let frame = 0, previous = 0, time = 0, visible = true;
        const draw = (dt: number): void => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            const width = Math.round(rect.width * dpr), height = Math.round(rect.height * dpr);
            if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }
            ctx.clearRect(0, 0, width, height);
            const scale = Math.max(width / W, height / H);
            ctx.setTransform(scale, 0, 0, scale, (width - W * scale) / 2, (height - H * scale) / 2);
            render(ctx, scene, day, weather, particles, fish, time, dt);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
        };
        const tick = (now: number): void => {
            frame = 0;
            if (!visible || document.hidden || motion.matches) { previous = 0; return; }
            const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
            previous = now; time += dt; draw(dt); frame = requestAnimationFrame(tick);
        };
        const sync = (): void => {
            if (frame) { cancelAnimationFrame(frame); frame = 0; }
            previous = 0;
            if (motion.matches) { draw(0); return; }
            if (visible && !document.hidden) frame = requestAnimationFrame(tick);
        };
        const intersection = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
        intersection?.observe(canvas);
        const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => { if (motion.matches) draw(0); });
        resize?.observe(canvas);
        document.addEventListener("visibilitychange", sync); motion.addEventListener("change", sync);
        sync();
        return () => { if (frame) cancelAnimationFrame(frame); intersection?.disconnect(); resize?.disconnect(); document.removeEventListener("visibilitychange", sync); motion.removeEventListener("change", sync); };
    }, [scene, day, weather]);
    return <canvas className="ambient-canvas" ref={ref} aria-hidden="true" />;
}