import { useGoogleLogin } from "@react-oauth/google";
import { IconCalendar, IconChecklist, IconClock, IconCloud, IconMapPin, IconRefresh } from "@tabler/icons";
import { CSSProperties, useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useRecoilState, useRecoilValue } from "recoil";
import { Task } from "../../api/Types";
import { calendarIdAtom, dockLocationAtom, dockWeatherViewAtom, taskListsMapAtom, userInfoAtom } from "../../recoil/Atoms";
import { QuickTickPage } from "../../util/QuickTickPage";
import { TaskUtil } from "../MyTasks/components/TaskUtil";
import AmbientScenes from "./AmbientScenes";
import NewsTicker from "./NewsTicker";
import { skyTime, skyWeather, SunTimes } from "./weatherScene";
import "./Dock.css";

interface Weather {
    current: { temperature_2m: number; weather_code: number; is_day?: number };
    daily: SunTimes & { temperature_2m_max: number[]; temperature_2m_min: number[] };
}

interface CalendarEvent {
    id: string;
    summary?: string;
    start: { date?: string; dateTime?: string };
    end: { date?: string; dateTime?: string };
}

const dayStart = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate());

const eventDate = (value: { date?: string; dateTime?: string }): Date => {
    if (value.date) {
        const [year, month, day] = value.date.split("-").map(Number);
        return new Date(year, month - 1, day);
    }
    return new Date(value.dateTime ?? "");
};

const weatherDescription = (code: number): string => {
    if (code === 0) return "Clear skies";
    if (code <= 3) return "Partly cloudy";
    if (code <= 48) return "Foggy";
    if (code <= 57) return "Drizzle";
    if (code <= 67) return "Rain";
    if (code <= 77) return "Snow";
    if (code <= 82) return "Rain showers";
    if (code <= 86) return "Snow showers";
    return "Thunderstorms";
};

function EventList({ events, empty }: { events: CalendarEvent[]; empty: string }): JSX.Element {
    if (!events.length) return <p className="dock-empty">{empty}</p>;
    return (
        <ul className="dock-list">
            {events.slice(0, 5).map((event) => {
                const start = eventDate(event.start);
                return (
                    <li key={event.id}>
                        <span className="dock-list-marker" />
                        <div>
                            <strong>{event.summary || "Untitled event"}</strong>
                            <span>
                                {start.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                                {event.start.dateTime
                                    ? ` · ${start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}`
                                    : " · All day"}
                            </span>
                        </div>
                    </li>
                );
            })}
            {events.length > 5 && <li className="dock-more">+{events.length - 5} more in your calendar</li>}
        </ul>
    );
}

function DockSky({ now, weather }: { now: Date; weather: Weather | null }): JSX.Element {
    const { day, progress } = skyTime(now, weather?.daily, weather?.current.is_day);
    const condition = skyWeather(weather?.current.weather_code);
    const edge = 1 - Math.min(1, Math.min(progress, 1 - progress) / 0.18);
    const celestialStyle: CSSProperties = {
        left: `${8 + 84 * progress}%`,
        top: `${70 - 48 * Math.sin(Math.PI * progress)}%`,
        ...(day ? { backgroundColor: `hsl(${45 - edge * 20}, 95%, ${75 - edge * 12}%)` } : {}),
    };
    const sceneStyle = { "--dock-twilight": day ? edge : 0 } as CSSProperties;
    return (
        <div className={`dock-sky dock-sky--${day ? "day" : "night"} dock-sky--${condition}`} style={sceneStyle} aria-hidden="true">
            <div className="dock-sky-twilight" />
            <div className="dock-stars" />
            <div className={`dock-celestial dock-celestial--${day ? "sun" : "moon"}`} style={celestialStyle} />
            <div className="dock-clouds dock-clouds--back" />
            <div className="dock-clouds dock-clouds--front" />
            <div className="dock-precipitation" />
            <div className="dock-sky-shade" />
        </div>
    );
}

export default function Dock(): JSX.Element {
    const user = useRecoilValue(userInfoAtom);
    const taskLists = useRecoilValue(taskListsMapAtom);
    const calendarId = useRecoilValue(calendarIdAtom);
    const [location, setLocation] = useRecoilState(dockLocationAtom);
    const [weatherView, setWeatherView] = useRecoilState(dockWeatherViewAtom);
    const [now, setNow] = useState(() => new Date());
    const [weather, setWeather] = useState<Weather | null>(null);
    const [weatherError, setWeatherError] = useState("");
    const [weatherLoading, setWeatherLoading] = useState(false);
    const [weatherRetry, setWeatherRetry] = useState(0);
    const [calendarToken, setCalendarToken] = useState<{ token: string; expiresAt: number } | null>(null);
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [calendarError, setCalendarError] = useState("");
    const [calendarLoading, setCalendarLoading] = useState(false);
    const [calendarRetry, setCalendarRetry] = useState(0);
    const dateKey = now.toDateString();

    const connectCalendar = useGoogleLogin({
        flow: "implicit",
        scope: "https://www.googleapis.com/auth/calendar.events.readonly",
        hint: user?.email,
        onSuccess: (response) => {
            setCalendarError("");
            setCalendarToken({ token: response.access_token, expiresAt: Date.now() + response.expires_in * 1000 });
        },
        onError: () => setCalendarError("Calendar access was not granted. Please try connecting again."),
    });

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    const requestLocation = (): void => {
        if (!navigator.geolocation) {
            setWeatherError("Location is not available in this browser.");
            return;
        }
        setWeatherLoading(true);
        setWeatherError("");
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                setLocation({ latitude: coords.latitude, longitude: coords.longitude });
                setWeatherLoading(false);
            },
            () => {
                setWeatherLoading(false);
                setWeatherError("Could not get your location. Check your browser permissions and try again.");
            },
            { timeout: 10000, maximumAge: 1800000 }
        );
    };

    useEffect(() => {
        if (!location) return;
        const controller = new AbortController();
        const load = async (): Promise<void> => {
            setWeatherLoading(true);
            setWeatherError("");
            try {
                const params = new URLSearchParams({
                    latitude: String(location.latitude),
                    longitude: String(location.longitude),
                    current: "temperature_2m,weather_code,is_day",
                    daily: "temperature_2m_max,temperature_2m_min,sunrise,sunset",
                    timezone: "auto",
                    timeformat: "unixtime",
                    past_days: "1",
                    forecast_days: "2",
                });
                const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`, { signal: controller.signal });
                if (!response.ok) throw new Error("Weather request failed");
                const data: Weather = await response.json();
                if (!controller.signal.aborted) setWeather(data);
            } catch {
                if (!controller.signal.aborted) setWeatherError("Weather is unavailable right now. Please try again.");
            } finally {
                if (!controller.signal.aborted) setWeatherLoading(false);
            }
        };
        setWeather(null);
        void load();
        const timer = window.setInterval(() => void load(), 30 * 60 * 1000);
        return () => {
            controller.abort();
            window.clearInterval(timer);
        };
    }, [location, weatherRetry, dateKey]);

    useEffect(() => {
        if (!calendarToken) return;
        const timer = window.setTimeout(() => {
            setCalendarToken(null);
            setEvents([]);
            setCalendarError("Calendar access expired. Connect again to keep your schedule up to date.");
        }, Math.max(0, calendarToken.expiresAt - Date.now()));
        return () => window.clearTimeout(timer);
    }, [calendarToken]);

    useEffect(() => {
        if (!calendarToken) return;
        const controller = new AbortController();
        const load = async (): Promise<void> => {
            setCalendarLoading(true);
            setCalendarError("");
            try {
                const start = dayStart(new Date());
                const end = new Date(start);
                end.setDate(end.getDate() + 4);
                const results: CalendarEvent[] = [];
                let pageToken = "";
                do {
                    const params = new URLSearchParams({
                        timeMin: start.toISOString(),
                        timeMax: end.toISOString(),
                        singleEvents: "true",
                        orderBy: "startTime",
                        maxResults: "250",
                    });
                    if (pageToken) params.set("pageToken", pageToken);
                    const id = encodeURIComponent(calendarId || user?.email || "primary");
                    const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${id}/events?${params}`, {
                        headers: { Authorization: `Bearer ${calendarToken.token}` },
                        signal: controller.signal,
                    });
                    if (!response.ok) throw new Error("Calendar request failed");
                    const data: { items?: CalendarEvent[]; nextPageToken?: string } = await response.json();
                    results.push(...(data.items ?? []));
                    pageToken = data.nextPageToken ?? "";
                } while (pageToken);
                if (!controller.signal.aborted) setEvents(results.filter((event) => event.start && event.end));
            } catch {
                if (!controller.signal.aborted) {
                    setEvents([]);
                    setCalendarError("Couldn't load events. Check calendar access and try again, or reconnect.");
                }
            } finally {
                if (!controller.signal.aborted) setCalendarLoading(false);
            }
        };
        setEvents([]);
        void load();
        const timer = window.setInterval(() => void load(), 5 * 60 * 1000);
        return () => {
            controller.abort();
            window.clearInterval(timer);
        };
    }, [calendarToken, calendarId, user?.email, dateKey, calendarRetry]);

    const tasks = useMemo(() => {
        const result: { task: Task; list: string; due?: Date }[] = [];
        taskLists.forEach((listTasks, key) => {
            const list = (JSON.parse(key) as { title: string }).title;
            listTasks.forEach((task) => {
                if (!task.completed && task.status !== "completed" && !task.deleted && !task.hidden) {
                    result.push({ task, list, due: TaskUtil.getTaskDueDate(task) });
                }
            });
        });
        return result.sort((a, b) => (a.due?.getTime() ?? Infinity) - (b.due?.getTime() ?? Infinity));
    }, [taskLists]);

    const today = dayStart(now);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const todayEvents = events.filter((event) => eventDate(event.start) < tomorrow && eventDate(event.end) > today);
    const laterEvents = events.filter((event) => eventDate(event.end) > tomorrow);
    const formatDue = useCallback((due?: Date): string => {
        if (!due) return "No due date";
        const start = dayStart(new Date());
        if (due < start) return `Overdue · ${due.toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
        if (due.getTime() === start.getTime()) return "Due today";
        return `Due ${due.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}`;
    }, []);

    const calendarContent = (items: CalendarEvent[], empty: string): JSX.Element => {
        if (!calendarToken) return <p className="dock-empty">Connect your calendar to see events here.</p>;
        if (calendarLoading && !events.length) return <p className="dock-empty">Loading your calendar…</p>;
        if (calendarError) return <p className="dock-empty">Events are unavailable right now.</p>;
        return <EventList events={items} empty={empty} />;
    };

    return (
        <main className="dock-page">
            <DockSky now={now} weather={weather} />
            <header className="dock-header">
                <div className="dock-live"><span /> LIVE VIEW</div>
            </header>

            <div className="dock-grid">
                <section className="dock-card dock-clock" aria-label="Current time">
                    <div className="dock-card-label"><IconClock size={17} /> THE PRESENT MOMENT</div>
                    <div className="dock-time">{now.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}</div>
                    <div className="dock-date">{now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</div>
                    <p>Make today a good one.</p>
                    <NewsTicker />
                    <div className="dock-clock-orbit" aria-hidden="true" />
                </section>

                <section className="dock-card dock-weather" aria-label="Current weather">
                    <div className="dock-card-heading"><div className="dock-card-label"><IconCloud size={17} /> OUTSIDE</div><span className="dock-card-number">01 / WEATHER</span></div>
                    <div className="dock-weather-switch" role="group" aria-label="Weather view">
                        <button type="button" aria-pressed={weatherView === "forecast"} onClick={() => setWeatherView("forecast")}>Forecast</button>
                        <button type="button" aria-pressed={weatherView === "quickfit"} onClick={() => setWeatherView("quickfit")}>QuickFit</button>
                    </div>
                    {weatherView === "quickfit" ? (
                        <>
                            <iframe
                                className="dock-quickfit-frame"
                                src="https://jamesgiu.github.io/quick-fit/"
                                title="QuickFit weather and clothing recommendations"
                                allow="geolocation"
                                loading="lazy"
                            
                            />
                            <p className="dock-weather-credit">QuickFit manages its own weather and location access. <a href="https://jamesgiu.github.io/quick-fit/" target="_blank" rel="noreferrer">Open QuickFit ↗</a></p>
                        </>
                    ) : weather && location ? (
                        <>
                            <div className="dock-temperature">{Math.round(weather.current.temperature_2m)}<span>°C</span></div>
                            <div className="dock-weather-description">{weatherDescription(weather.current.weather_code)}</div>
                            <div className="dock-weather-range">H: {Math.round(weather.daily.temperature_2m_max[1])}° &nbsp; L: {Math.round(weather.daily.temperature_2m_min[1])}°</div>
                        </>
                    ) : <p className="dock-empty dock-weather-empty">{weatherLoading ? "Finding your forecast…" : "A little look at the weather where you are."}</p>}
                    {weatherError && <p className="dock-error" role="status">{weatherError}</p>}
                    <div className="dock-weather-actions">
                        <button type="button" className="dock-text-button" onClick={requestLocation}><IconMapPin size={15} /> {weatherView === "quickfit" ? (location ? "Update dock sky location" : "Use location for dock sky") : (location ? "Update location" : "Use my location")}</button>
                        {location && <button type="button" className="dock-text-button" onClick={() => { setLocation(null); setWeather(null); setWeatherError(""); }}>Remove</button>}
                        {location && weatherError && <button type="button" className="dock-text-button" onClick={() => setWeatherRetry((value) => value + 1)}><IconRefresh size={14} /> Retry</button>}
                    </div>
                    <p className="dock-weather-credit">Dock location is saved on this device and sent to <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a> for {weatherView === "quickfit" ? "the animated sky" : "your forecast"}.</p>
                </section>

                <section className="dock-card dock-tasks">
                    <div className="dock-card-heading"><div className="dock-card-label"><IconChecklist size={17} /> YOUR TO-DO</div><span className="dock-card-number">02 / TASKS</span></div>
                    <div className="dock-section-title"><div><h2>Coming up</h2><p>A few things to keep in mind.</p></div><Link to={QuickTickPage.MY_TASKS}>All tasks ↗</Link></div>
                    {!user ? <p className="dock-empty">Sign in with Google to see your tasks.</p> : tasks.length ? (
                        <ul className="dock-list dock-task-list">
                            {tasks.slice(0, 5).map(({ task, list, due }) => <li key={`${list}-${task.id}`}><span className="dock-task-check" /><div><strong>{task.title || "Untitled task"}</strong><span>{formatDue(due)} · {list}</span></div></li>)}
                        </ul>
                    ) : <p className="dock-empty">Nothing on your list. Enjoy the breathing room.</p>}
                </section>

                <section className="dock-card dock-today">
                    <div className="dock-card-heading"><div className="dock-card-label"><IconCalendar size={17} /> ON THE CALENDAR</div><span className="dock-card-number">03 / TODAY</span></div>
                    <div className="dock-section-title"><div><h2>Today</h2><p>What the day has in store.</p></div><Link to={QuickTickPage.CALENDAR}>Calendar ↗</Link></div>
                    {calendarContent(todayEvents, "No events today. Your time is yours.")}
                </section>

                <section className="dock-card dock-next">
                    <div className="dock-card-heading"><div className="dock-card-label"><IconCalendar size={17} /> A LITTLE FURTHER OUT</div><span className="dock-card-number">04 / NEXT UP</span></div>
                    <div className="dock-section-title"><div><h2>Next few days</h2><p>Tomorrow and the following two days.</p></div></div>
                    {calendarContent(laterEvents, "Nothing scheduled for the next few days.")}
                </section>
            </div>
            <div className="dock-calendar-controls">
                <div><strong>YOUR CALENDAR, YOUR CHOICE</strong><p>Events require separate read-only Google Calendar permission. {calendarId ? `Using your selected calendar: ${calendarId}.` : "Using your account calendar."}</p></div>
                <div className="dock-calendar-buttons">
                    {calendarToken && <button type="button" onClick={() => setCalendarRetry((value) => value + 1)}>Refresh events</button>}
                    <button type="button" onClick={() => connectCalendar()}>{calendarToken ? "Reconnect calendar" : "Connect calendar"}</button>
                    {calendarToken && <button type="button" onClick={() => { setCalendarToken(null); setEvents([]); setCalendarError(""); }}>Disconnect</button>}
                </div>
                {calendarError && <p className="dock-error" role="status">{calendarError}</p>}
            </div>
            <AmbientScenes day={skyTime(now, weather?.daily, weather?.current.is_day).day} weather={skyWeather(weather?.current.weather_code)} weatherKnown={Boolean(weather && location)} />
        </main>
    );
}