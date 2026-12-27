import { useEffect, useState } from "react";
import { Headline, readHeadlines } from "./newsFeed";

const FEED_URL = "https://api.rss2json.com/v1/api.json?rss_url=https%3A%2F%2Ffeeds.bbci.co.uk%2Fnews%2Fworld%2Frss.xml&count=10";

export default function NewsTicker(): JSX.Element {
    const [headlines, setHeadlines] = useState<Headline[]>([]);
    const [index, setIndex] = useState(0);
    const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
    const [retry, setRetry] = useState(0);
    const [paused, setPaused] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
    const [interacting, setInteracting] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        const load = async (): Promise<void> => {
            try {
                const response = await fetch(FEED_URL, { signal: controller.signal });
                if (!response.ok) throw new Error("News request failed");
                const items = readHeadlines(await response.json());
                if (!items.length) throw new Error("No headlines available");
                if (!controller.signal.aborted) {
                    setHeadlines(items);
                    setIndex(0);
                    setStatus("ready");
                }
            } catch {
                if (!controller.signal.aborted) setStatus("error");
            }
        };
        void load();
        const timer = window.setInterval(() => void load(), 15 * 60 * 1000);
        return () => { controller.abort(); window.clearInterval(timer); };
    }, [retry]);

    useEffect(() => {
        if (paused || interacting || headlines.length < 2) return;
        const timer = window.setInterval(() => setIndex((current) => (current + 1) % headlines.length), 15000);
        return () => window.clearInterval(timer);
    }, [headlines.length, paused, interacting]);

    const headline = headlines[index];
    return (
        <section className="dock-news" aria-label="World news headlines"
            onMouseEnter={() => setInteracting(true)} onMouseLeave={(event) => setInteracting(event.currentTarget.contains(document.activeElement))}
            onFocusCapture={() => setInteracting(true)} onBlurCapture={(event) => setInteracting(event.currentTarget.contains(event.relatedTarget))}>
            <div className="dock-news-heading">
                <span>WORLD NEWS <span className="dock-news-dot">●</span> BBC</span>
                {headlines.length > 1 && <span className="dock-news-count">{index + 1} / {headlines.length}</span>}
            </div>
            {headline ? (
                <a className="dock-news-headline" href={headline.url} target="_blank" rel="noopener noreferrer">{headline.title} <span aria-hidden="true">↗</span></a>
            ) : <div className="dock-news-message" role="status">{status === "error" ? "Headlines are unavailable right now." : "Loading headlines…"}</div>}
            <div className="dock-news-bottom">
                <span>BBC News · via rss2json</span>
                <div className="dock-news-controls">
                    {status === "error" && <button type="button" onClick={() => { setStatus(headlines.length ? "ready" : "loading"); setRetry((value) => value + 1); }}>Retry</button>}
                    {headlines.length > 1 && <>
                        <button type="button" aria-label="Previous headline" onClick={() => setIndex((current) => (current - 1 + headlines.length) % headlines.length)}>←</button>
                        <button type="button" aria-label={paused ? "Resume headline rotation" : "Pause headline rotation"} aria-pressed={paused} onClick={() => setPaused((value) => !value)}>{paused ? "Play" : "Pause"}</button>
                        <button type="button" aria-label="Next headline" onClick={() => setIndex((current) => (current + 1) % headlines.length)}>→</button>
                    </>}
                </div>
            </div>
        </section>
    );
}