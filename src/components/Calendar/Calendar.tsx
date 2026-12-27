import { Alert, Button, Collapse, TextInput } from "@mantine/core";
import { IconCalendar, IconExternalLink, IconInfoCircle, IconSettings } from "@tabler/icons";
import { FormEvent, useState } from "react";
import { useRecoilState, useRecoilValue } from "recoil";
import { calendarIdAtom, userInfoAtom } from "../../recoil/Atoms";
import "./Calendar.css";

export default function Calendar(): JSX.Element {
    const userInfo = useRecoilValue(userInfoAtom);
    const [savedCalendarId, setSavedCalendarId] = useRecoilState(calendarIdAtom);
    const [calendarIdInput, setCalendarIdInput] = useState(savedCalendarId);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [error, setError] = useState("");
    const calendarId = savedCalendarId || userInfo?.email || "";
    const parameters = new URLSearchParams({ src: calendarId, mode: "MONTH", showPrint: "0" });
    const embedUrl = `https://calendar.google.com/calendar/embed?${parameters.toString()}`;

    const saveCalendar = (event: FormEvent<HTMLFormElement>): void => {
        event.preventDefault();
        const id = calendarIdInput.trim();
        if (!id || /\s/.test(id) || id.includes("<") || id.includes(">") || id.includes("://")) {
            setError("Enter a calendar ID, not an embed link or code.");
            return;
        }
        setSavedCalendarId(id);
        setCalendarIdInput(id);
        setError("");
        setSettingsOpen(false);
    };

    const useAccountCalendar = (): void => {
        setSavedCalendarId("");
        setCalendarIdInput("");
        setError("");
        setSettingsOpen(false);
    };

    return (
        <div className="calendar-page">
            <header className="calendar-page-header">
                <div>
                    <div className="calendar-eyebrow">
                        <IconCalendar size={16} /> YOUR SCHEDULE
                    </div>
                    <h1>Calendar</h1>
                    <p>Your month at a glance, without leaving QuickTick.</p>
                </div>
                <div className="calendar-header-actions">
                    {calendarId && (
                        <Button
                            variant="light"
                            leftIcon={<IconSettings size={17} />}
                            onClick={(): void => setSettingsOpen((open) => !open)}
                            aria-expanded={settingsOpen}
                            aria-controls="calendar-settings"
                        >
                            Calendar settings
                        </Button>
                    )}
                    <Button
                        component="a"
                        href="https://calendar.google.com/calendar/"
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="subtle"
                        rightIcon={<IconExternalLink size={16} />}
                    >
                        Open Google Calendar
                    </Button>
                </div>
            </header>

            <Collapse in={settingsOpen || !calendarId} id="calendar-settings">
                <section className="calendar-settings" aria-labelledby="calendar-settings-title">
                    <h2 id="calendar-settings-title">Choose a calendar</h2>
                    <p>
                        {userInfo?.email
                            ? `Your Google account calendar (${userInfo.email}) is used by default. To show another calendar, enter its calendar ID below.`
                            : "Sign in to QuickTick to use your account calendar, or enter a Google Calendar ID below."}
                    </p>
                    <form onSubmit={saveCalendar} className="calendar-settings-form">
                        <TextInput
                            label="Calendar ID"
                            placeholder="you@gmail.com"
                            value={calendarIdInput}
                            onChange={(event): void => {
                                setCalendarIdInput(event.currentTarget.value);
                                setError("");
                            }}
                            error={error}
                            className="calendar-id-input"
                        />
                        <Button type="submit">Show calendar</Button>
                        {savedCalendarId && (
                            <Button type="button" variant="subtle" onClick={useAccountCalendar}>
                                {userInfo?.email ? "Use account calendar" : "Clear saved calendar"}
                            </Button>
                        )}
                    </form>
                    <p className="calendar-help">
                        Find the ID in Google Calendar settings under “Integrate calendar”.{" "}
                        <a
                            href="https://support.google.com/calendar/answer/41207"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            Google’s calendar embedding help
                        </a>
                    </p>
                </section>
            </Collapse>

            <Alert className="calendar-notice" icon={<IconInfoCircle size={18} />} color="teal" variant="light">
                Google controls access to this view. For private calendars, sign in to the Google account that has
                access; browser settings may block sign-in inside an embed. You do not need to make your calendar
                public. If it does not load, open it in Google Calendar instead.
            </Alert>

            {calendarId ? (
                <>
                    <p className="calendar-current">Showing: {calendarId}</p>
                    <section className="calendar-frame-container" aria-label="Google Calendar month view">
                        <iframe
                            title="Google Calendar month view"
                            src={embedUrl}
                            className="calendar-frame"
                            referrerPolicy="strict-origin-when-cross-origin"
                        />
                    </section>
                </>
            ) : (
                <div className="calendar-empty">
                    <span className="calendar-empty-icon">
                        <IconCalendar size={28} />
                    </span>
                    <h2>Your calendar lives here</h2>
                    <p>Choose a calendar above to see your month at a glance.</p>
                </div>
            )}
        </div>
    );
}
