import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/components/Dock/newsFeed.ts", import.meta.url), "utf8");
const javascript = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } }).outputText;
const { readHeadlines } = await import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);

test("extracts usable headlines and safe links from a successful feed", () => {
    assert.deepEqual(readHeadlines({ status: "ok", items: [
        { title: " A headline ", link: "https://example.com/story" },
        { title: "Unsafe", link: "javascript:alert(1)" },
        { title: "No link", link: "not a URL" },
        { title: " ", link: "https://example.com" },
        null,
    ] }), [{ title: "A headline", url: "https://example.com/story" }]);
});

test("handles unavailable and malformed feeds", () => {
    assert.deepEqual(readHeadlines(null), []);
    assert.deepEqual(readHeadlines({ status: "error", items: [] }), []);
    assert.deepEqual(readHeadlines({ status: "ok", items: "invalid" }), []);
});

test("limits the number of headlines", () => {
    const items = Array.from({ length: 15 }, (_, index) => ({ title: `Headline ${index}`, link: `https://example.com/${index}` }));
    assert.equal(readHeadlines({ status: "ok", items }).length, 10);
});