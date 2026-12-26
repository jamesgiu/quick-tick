import { IconArrowBackUp, IconBolt, IconClock, IconFlame } from "@tabler/icons";
import { useEffect, useMemo, useState } from "react";
import { useRecoilState, useRecoilValue } from "recoil";
import { taskListsAtom, timersMapAtom, runningTimersAtom } from "../../recoil/Atoms";
import Timer from "./Timer";
import { DAYS, elapsedSeconds, formatTime, readTimers, timerKey } from "./timerUtils";
import "./Timecharging.css";

export default function Timecharging(): JSX.Element {
    const taskLists = useRecoilValue(taskListsAtom);
    const [storedTimers, setStoredTimers] = useRecoilState(timersMapAtom);
    const [runningTimers, setRunningTimers] = useRecoilState(runningTimersAtom);
    const [selectedDay, setSelectedDay] = useState(() => (new Date().getDay() + 6) % 7);
    const [now, setNow] = useState(() => Date.now());
    const savedTimers = useMemo(() => readTimers(storedTimers), [storedTimers]);
    const runningCount = Object.keys(runningTimers).length;

    useEffect(() => {
        if (!runningCount) return undefined;
        const updateClock = (): void => setNow(Date.now());
        updateClock();
        const interval = window.setInterval(updateClock, 1000);
        document.addEventListener("visibilitychange", updateClock);
        return () => {
            window.clearInterval(interval);
            document.removeEventListener("visibilitychange", updateClock);
        };
    }, [runningCount]);

    const getSeconds = (id: string, day: number): number => {
        const key = timerKey(id, day);
        return elapsedSeconds(savedTimers.get(key) ?? 0, runningTimers[key], now);
    };

    const dayTotals = DAYS.map((_, day) => taskLists.reduce((total, list) => total + getSeconds(list.id, day), 0));
    const total = dayTotals.reduce((sum, dayTotal) => sum + dayTotal, 0);
    const dayTotal = dayTotals[selectedDay];
    const goalProgress = Math.min(100, (dayTotal / 3600) * 100);

    const toggleTimer = (id: string): void => {
        const key = timerKey(id, selectedDay);
        const timestamp = Date.now();
        const running = runningTimers[key];
        setNow(timestamp);
        if (running) {
            setStoredTimers((current) => {
                const next = readTimers(current);
                next.set(key, elapsedSeconds(next.get(key) ?? 0, running, timestamp));
                return JSON.stringify([...next]);
            });
            setRunningTimers((current) => {
                const next = { ...current };
                delete next[key];
                return next;
            });
        } else {
            setRunningTimers((current) => ({
                ...current,
                [key]: { startedAt: timestamp, baseSeconds: savedTimers.get(key) ?? 0 },
            }));
        }
    };

    const resetTimers = (): void => {
        if (!window.confirm("Reset all tracked time and stop every running timer? This cannot be undone.")) return;
        setRunningTimers({});
        setStoredTimers(undefined);
    };

    return (
        <div className="timecharging">
            <div className="charge-header">
                <div>
                    <div className="charge-eyebrow">
                        <IconBolt size={15} /> YOUR FOCUS SPACE
                    </div>
                    <h1>
                        Make time <span>count.</span>
                    </h1>
                    <p>Small moments add up to big things. Let’s get into it.</p>
                </div>
                <button type="button" className="charge-reset" onClick={resetTimers}>
                    <IconArrowBackUp size={17} /> Reset all
                </button>
            </div>

            <section className="charge-overview" aria-label="Time tracking overview">
                <div className="charge-overview__main">
                    <div className="charge-overview__label">
                        <IconFlame size={17} /> A LITTLE EVERY DAY
                    </div>
                    <h2>
                        Good things take time<span>.</span>
                    </h2>
                    <p>Show up, settle in, and celebrate the progress you make.</p>
                    <div className="charge-goal-label">
                        <span>{DAYS[selectedDay]}’s focus</span>
                        <strong>
                            {formatTime(dayTotal)} <small>/ 1 hr</small>
                        </strong>
                    </div>
                    <div
                        className="charge-progress charge-progress--overview"
                        role="progressbar"
                        aria-label={`${DAYS[selectedDay]} focus towards one hour`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.floor(goalProgress)}
                    >
                        <span style={{ width: `${goalProgress}%` }} />
                    </div>
                    <div className="charge-goal-note">
                        {dayTotal >= 3600
                            ? "One hour in the bag. Amazing work! ✨"
                            : "A little progress is still progress ✨"}
                    </div>
                </div>
                <div className="charge-overview__stats">
                    <div>
                        <IconClock size={18} />
                        <span>TOTAL TRACKED</span>
                        <strong>{formatTime(total)}</strong>
                        <small>Across your task lists</small>
                    </div>
                    <div>
                        <IconBolt size={18} />
                        <span>ACTIVE TIMERS</span>
                        <strong>{String(runningCount).padStart(2, "0")}</strong>
                        <small>{runningCount ? "You’re on a roll" : "Ready when you are"}</small>
                    </div>
                </div>
            </section>

            <section className="charge-days-section" aria-labelledby="charge-days-title">
                <div className="charge-section-heading">
                    <div>
                        <span className="charge-kicker">PICK YOUR DAY</span>
                        <h2 id="charge-days-title">Your time, your rhythm.</h2>
                    </div>
                    <p>Timers keep running until paused, even if you leave. Time stays until reset.</p>
                </div>
                <div className="charge-days" aria-label="Choose a day">
                    {DAYS.map((day, index) => (
                        <button
                            type="button"
                            key={day}
                            className={`charge-day${selectedDay === index ? " is-selected" : ""}`}
                            aria-pressed={selectedDay === index}
                            onClick={(): void => setSelectedDay(index)}
                        >
                            <span>{day.slice(0, 3)}</span>
                            <strong>{formatTime(dayTotals[index])}</strong>
                            <i className={dayTotals[index] > 0 ? "has-time" : ""} />
                        </button>
                    ))}
                </div>
            </section>

            <section className="charge-timers" aria-labelledby="charge-timers-title">
                <div className="charge-section-heading">
                    <div>
                        <span className="charge-kicker">LET’S DO THIS</span>
                        <h2 id="charge-timers-title">{DAYS[selectedDay]}’s focus</h2>
                    </div>
                    <p>Start a timer and watch your progress grow.</p>
                </div>
                {taskLists.length ? (
                    <div className="charge-card-grid">
                        {taskLists.map((list) => (
                            <Timer
                                key={list.id}
                                name={list.title}
                                seconds={getSeconds(list.id, selectedDay)}
                                isRunning={!!runningTimers[timerKey(list.id, selectedDay)]}
                                onToggle={(): void => toggleTimer(list.id)}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="charge-empty">
                        <IconBolt size={24} />
                        <h3>Your focus space awaits.</h3>
                        <p>Create or load a task list to start tracking your time.</p>
                    </div>
                )}
            </section>
        </div>
    );
}
