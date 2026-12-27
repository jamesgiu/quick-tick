import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/components/Dock/weatherScene.ts", import.meta.url), "utf8");
const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { skyTime, skyWeather } = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);

test("weather codes select the right animated scene", () => {
    assert.equal(skyWeather(), "clear");
    assert.equal(skyWeather(0), "clear");
    assert.equal(skyWeather(3), "cloudy");
    assert.equal(skyWeather(45), "cloudy");
    assert.equal(skyWeather(61), "rain");
    assert.equal(skyWeather(95), "rain");
    assert.equal(skyWeather(75), "snow");
    assert.equal(skyWeather(85), "snow");
});

test("sun and moon follow real sunrise and sunset instants", () => {
    const times = { sunrise: [6 * 3600, 30 * 3600], sunset: [18 * 3600, 42 * 3600] };
    assert.deepEqual(skyTime(new Date(6 * 3600000), times), { day: true, progress: 0 });
    assert.deepEqual(skyTime(new Date(12 * 3600000), times), { day: true, progress: 0.5 });
    assert.deepEqual(skyTime(new Date(18 * 3600000), times), { day: false, progress: 0 });
    assert.deepEqual(skyTime(new Date(24 * 3600000), times), { day: false, progress: 0.5 });
    assert.deepEqual(skyTime(new Date(30 * 3600000), times), { day: true, progress: 0 });
});

test("missing solar data falls back safely, including polar day and night", () => {
    const noon = new Date(2026, 5, 1, 12);
    assert.deepEqual(skyTime(noon), { day: true, progress: 0.5 });
    assert.equal(skyTime(noon, { sunrise: [null], sunset: [null] }, 0).day, false);
    assert.equal(skyTime(noon, { sunrise: [null], sunset: [null] }, 1).day, true);
});