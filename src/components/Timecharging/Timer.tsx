import { IconBolt, IconCheck, IconPlayerPause, IconPlayerPlay } from "@tabler/icons";
import { formatTime, nextMilestone } from "./timerUtils";

interface TimerProps {
    name: string;
    seconds: number;
    isRunning: boolean;
    onToggle: () => void;
}

export default function Timer({ name, seconds, isRunning, onToggle }: TimerProps): JSX.Element {
    const milestone = nextMilestone(seconds);
    const previousMilestone = milestone <= 15 * 60 ? 0 : milestone <= 30 * 60 ? 15 * 60 : milestone - 30 * 60;
    const progress = Math.min(100, ((seconds - previousMilestone) / (milestone - previousMilestone)) * 100);
    const completed = seconds >= 60 * 60 ? 3 : seconds >= 30 * 60 ? 2 : seconds >= 15 * 60 ? 1 : 0;
    const encouragement = isRunning
        ? completed > 0
            ? "Look at you go. Keep that momentum!"
            : "You're doing great. One moment at a time."
        : seconds > 0
        ? "Nice work so far. Ready for another round?"
        : "A little focus goes a long way.";

    return (
        <article className={`charge-card${isRunning ? " charge-card--running" : ""}`}>
            <div className="charge-card__top">
                <span className="charge-card__icon" aria-hidden="true">
                    <IconBolt size={20} />
                </span>
                <div className="charge-card__heading">
                    <h3>{name}</h3>
                    <span className="charge-card__status">
                        <span className="charge-status-dot" /> {isRunning ? "FOCUS IN PROGRESS" : "READY WHEN YOU ARE"}
                    </span>
                </div>
                <button
                    type="button"
                    className={`charge-toggle${isRunning ? " charge-toggle--pause" : ""}`}
                    onClick={onToggle}
                    aria-label={`${isRunning ? "Pause" : "Start"} timer for ${name}`}
                >
                    {isRunning ? <IconPlayerPause size={17} /> : <IconPlayerPlay size={17} />}
                    {isRunning ? "Pause" : seconds > 0 ? "Resume" : "Start"}
                </button>
            </div>
            <div className="charge-card__time">{formatTime(seconds)}</div>
            <p className="charge-card__encouragement">{encouragement}</p>
            <div className="charge-card__progress-label">
                <span>Next milestone</span>
                <strong>{milestone / 60} min</strong>
            </div>
            <div
                className="charge-progress"
                role="progressbar"
                aria-label={`${name}: progress to ${milestone / 60} minutes`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.floor(progress)}
            >
                <span style={{ width: `${progress}%` }} />
            </div>
            <div className="charge-milestones" aria-label={`${completed} of 3 milestone badges earned`}>
                {[15, 30, 60].map((minutes, index) => (
                    <span
                        key={minutes}
                        className={completed > index ? "charge-milestone is-earned" : "charge-milestone"}
                    >
                        {completed > index && <IconCheck size={12} />} {minutes === 60 ? "1 hour" : `${minutes} min`}
                    </span>
                ))}
            </div>
        </article>
    );
}
