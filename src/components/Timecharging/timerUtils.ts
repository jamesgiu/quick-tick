import { RunningTimer } from "../../recoil/Atoms";

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const timerKey = (id: string, day: number): string => JSON.stringify([id, day]);

export function readTimers(value: string | undefined): Map<string, number> {
    if (!value) return new Map();
    try {
        const entries: unknown = JSON.parse(value);
        if (!Array.isArray(entries)) return new Map();
        return new Map(
            entries.filter(
                (entry): entry is [string, number] =>
                    Array.isArray(entry) &&
                    typeof entry[0] === "string" &&
                    typeof entry[1] === "number" &&
                    Number.isFinite(entry[1]) &&
                    entry[1] >= 0
            )
        );
    } catch {
        return new Map();
    }
}

export function elapsedSeconds(savedSeconds: number, running: RunningTimer | undefined, now: number): number {
    return running ? running.baseSeconds + Math.max(0, now - running.startedAt) / 1000 : savedSeconds;
}

export function formatTime(seconds: number): string {
    const total = Math.max(0, Math.floor(seconds));
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const remaining = total % 60;
    return [hours, minutes, remaining].map((part) => String(part).padStart(2, "0")).join(":");
}

export function nextMilestone(seconds: number): number {
    if (seconds < 15 * 60) return 15 * 60;
    if (seconds < 30 * 60) return 30 * 60;
    if (seconds < 60 * 60) return 60 * 60;
    return (Math.floor(seconds / (30 * 60)) + 1) * 30 * 60;
}
