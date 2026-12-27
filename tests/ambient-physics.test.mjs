import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/components/Dock/ambientPhysics.ts", import.meta.url), "utf8");
const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { stepSchool } = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);
const swimmer = (x, y, vx = 0, vy = 0) => ({ x, y, vx, vy, size: 1, phase: 0, color: "red" });

test("school simulation stays finite and bounded over time", () => {
    const fish = [swimmer(10, 60, -35, -16), swimmer(1190, 340, 35, 16), swimmer(600, 200)];
    for (let i = 0; i < 10000; i++) stepSchool(fish, 1 / 60, i / 60);
    for (const f of fish) {
        assert.ok(Number.isFinite(f.x) && Number.isFinite(f.y));
        assert.ok(f.x >= 0 && f.x <= 1200 && f.y >= 55 && f.y <= 355);
        assert.ok(Math.abs(f.vx) <= 35 && Math.abs(f.vy) <= 16);
    }
});

test("caps frame gaps and separates nearby fish", () => {
    const normal = [swimmer(300, 180), swimmer(310, 180)];
    const delayed = [swimmer(300, 180), swimmer(310, 180)];
    stepSchool(normal, 0.05, 0);
    stepSchool(delayed, 50, 0);
    assert.deepEqual(normal, delayed);
    assert.ok(normal[0].vx < 0 && normal[1].vx > 0);
});

test("zero and negative time steps do not move fish", () => {
    const fish = [swimmer(400, 200, 10, 2)];
    const original = { ...fish[0] };
    stepSchool(fish, -1, 0);
    assert.deepEqual(fish[0], original);
});