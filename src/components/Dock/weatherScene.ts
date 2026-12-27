export interface SunTimes {
    sunrise: (number | null)[];
    sunset: (number | null)[];
}

export type SkyWeather = "clear" | "cloudy" | "rain" | "snow";

export function skyWeather(code?: number): SkyWeather {
    if (code === undefined || code === 0 || code === 1) return "clear";
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) return "rain";
    return "cloudy";
}

const clamp = (value: number): number => Math.max(0, Math.min(1, value));

/** Use real sunrise and sunset instants when available; otherwise use the device's local day. */
export function skyTime(now: Date, times?: SunTimes, isDay?: number): { day: boolean; progress: number } {
    const instant = now.getTime();
    const intervals = (times?.sunrise ?? []).map((sunrise, index) => ({
        sunrise: sunrise === null ? NaN : sunrise * 1000,
        sunset: times?.sunset[index] == null ? NaN : times.sunset[index]! * 1000,
    })).filter(({ sunrise, sunset }) => Number.isFinite(sunrise) && Number.isFinite(sunset) && sunset > sunrise);

    const daylight = intervals.find(({ sunrise, sunset }) => instant >= sunrise && instant < sunset);
    if (daylight) return { day: true, progress: clamp((instant - daylight.sunrise) / (daylight.sunset - daylight.sunrise)) };

    const previousSunset = Math.max(...intervals.map(({ sunset }) => sunset).filter((sunset) => sunset <= instant));
    const nextSunrise = Math.min(...intervals.map(({ sunrise }) => sunrise).filter((sunrise) => sunrise > instant));
    if (Number.isFinite(previousSunset) && Number.isFinite(nextSunrise)) {
        return { day: false, progress: clamp((instant - previousSunset) / (nextSunrise - previousSunset)) };
    }

    // Missing solar times can occur during polar day/night. Preserve the API's day/night state.
    const hours = now.getHours() + now.getMinutes() / 60 + now.getSeconds() / 3600;
    const day = isDay === undefined ? hours >= 6 && hours < 18 : isDay === 1;
    return { day, progress: day ? clamp((hours - 6) / 12) : ((hours + 6) % 24) / 12 % 1 };
}