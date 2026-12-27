import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

// Transpile the pure TypeScript helpers using the project's existing TypeScript dependency.
const source = await readFile(new URL("../src/components/Timecharging/timerUtils.ts", import.meta.url), "utf8");
const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { elapsedSeconds, formatTime, nextMilestone, readTimers, timerKey } = await import(
    `data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`
);

test("elapsed time follows the clock even if updates are delayed", () => {
    const running = { startedAt: 1000, baseSeconds: 12.25 };
    assert.equal(elapsedSeconds(12.25, running, 10600), 21.85);
    assert.equal(elapsedSeconds(12.25, running, 500), 12.25);
    assert.equal(elapsedSeconds(21.85, undefined, 90000), 21.85);
});

test("fractional seconds survive pause and resume", () => {
    const paused = elapsedSeconds(0, { startedAt: 0, baseSeconds: 0 }, 750);
    assert.equal(elapsedSeconds(paused, { startedAt: 2000, baseSeconds: paused }, 2500), 1.25);
});

test("legacy saved timers load safely", () => {
    const key = timerKey("list", 0);
    assert.equal(readTimers(JSON.stringify([[key, 42]])).get(key), 42);
    assert.equal(readTimers("bad json").size, 0);
    assert.equal(readTimers(JSON.stringify([[key, -1], [key, "wrong"]])).size, 0);
});

test("time formatting does not wrap at 24 hours", () => {
    assert.equal(formatTime(59.99), "00:00:59");
    assert.equal(formatTime(25 * 3600 + 61), "25:01:01");
});

test("milestones advance at their boundaries", () => {
    assert.equal(nextMilestone(899), 900);
    assert.equal(nextMilestone(900), 1800);
    assert.equal(nextMilestone(1800), 3600);
    assert.equal(nextMilestone(3600), 5400);
});