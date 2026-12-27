export interface Headline {
    title: string;
    url: string;
}

/** Treat the public feed as untrusted input before using its links. */
export function readHeadlines(data: unknown): Headline[] {
    if (!data || typeof data !== "object") return [];
    const feed = data as Record<string, unknown>;
    if (feed.status !== "ok" || !Array.isArray(feed.items)) return [];
    return feed.items.flatMap((item: unknown) => {
        if (!item || typeof item !== "object") return [];
        const story = item as Record<string, unknown>;
        if (typeof story.title !== "string" || typeof story.link !== "string" || !story.title.trim()) return [];
        try {
            const url = new URL(story.link);
            if (url.protocol !== "https:" && url.protocol !== "http:") return [];
            return [{ title: story.title.trim(), url: url.href }];
        } catch {
            return [];
        }
    }).slice(0, 10);
}