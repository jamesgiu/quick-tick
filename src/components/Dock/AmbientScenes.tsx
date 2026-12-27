import { useEffect, useState } from "react";
import AmbientCanvas from "./AmbientCanvas";
import { SkyWeather } from "./weatherScene";
import "./AmbientScenes.css";

const SCENES = ["Underwater", "Wildflower meadow", "Cat café"] as const;
const WEATHER_LABELS: Record<SkyWeather, string> = { clear: "clear", cloudy: "cloudy", rain: "rainy", snow: "snowy" };

type SceneProps = { day: boolean; weather: SkyWeather };

function OutdoorSky({ day, weather, precipitation = true }: SceneProps & { precipitation?: boolean }): JSX.Element {
    return <>
        <rect width="1200" height="400" fill={day ? "#9bc7ba" : "#283b50"} />
        <circle cx="850" cy="90" r="37" fill={day ? "#f6d697" : "#e5e5ca"} opacity={weather === "clear" ? 0.9 : 0.45} />
        {!day && <g fill="#f4e4b7" opacity=".8"><circle cx="100" cy="50" r="2"/><circle cx="265" cy="95" r="2"/><circle cx="405" cy="37" r="2"/><circle cx="750" cy="65" r="2"/><circle cx="1100" cy="116" r="2"/></g>}
        {weather !== "clear" && <g className="ambient-cloud" fill={day ? "#d8dfd1" : "#738593"} opacity=".8"><ellipse cx="310" cy="75" rx="130" ry="25"/><ellipse cx="285" cy="58" rx="65" ry="29"/><ellipse cx="700" cy="108" rx="150" ry="23"/><ellipse cx="660" cy="90" rx="70" ry="27"/></g>}
        {precipitation && weather === "rain" && <rect className="ambient-rain" width="1200" height="400" fill="url(#ambient-rain-pattern)" />}
        {precipitation && weather === "snow" && <rect className="ambient-snow" width="1200" height="400" fill="url(#ambient-snow-pattern)" />}
    </>;
}

function SceneDefinitions(): JSX.Element {
    return <defs>
        <pattern id="ambient-rain-pattern" width="32" height="42" patternUnits="userSpaceOnUse"><path d="M12 0l-7 18 M30 22l-7 18" stroke="#d7f0e9" strokeWidth="1.7" opacity=".65" /></pattern>
        <pattern id="ambient-snow-pattern" width="55" height="48" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="2.5" fill="#fff"/><circle cx="40" cy="35" r="2" fill="#fff"/></pattern>
        <linearGradient id="ambient-water" x2="0" y2="1"><stop stopColor="#56a39c"/><stop offset="1" stopColor="#103e4c"/></linearGradient>
        <linearGradient id="ambient-water-night" x2="0" y2="1"><stop stopColor="#286175"/><stop offset="1" stopColor="#102b40"/></linearGradient>
        <linearGradient id="ambient-room" x2="1" y2="1"><stop stopColor="#e5c7a2"/><stop offset="1" stopColor="#a57862"/></linearGradient>
        <clipPath id="ambient-window"><rect x="505" y="42" width="432" height="226" rx="100" /></clipPath>
    </defs>;
}

function Underwater({ day, weather }: SceneProps): JSX.Element {
    return <>
        <rect width="1200" height="400" fill={day ? "url(#ambient-water)" : "url(#ambient-water-night)"} />
        <path d="M0 43 Q150 32 300 43 T600 43 T900 43 T1200 43 V0 H0Z" fill={day ? "#c4dfc3" : "#415d6a"} opacity=".7" />
        {day && weather === "clear" && <g className="ambient-rays" fill="#d5efcb" opacity=".16"><path d="M220 42h45L125 400H30z"/><path d="M515 42h32L448 400H370z"/><path d="M845 42h35L800 400H710z"/></g>}
        {weather === "rain" && <rect className="ambient-rain" width="1200" height="45" fill="url(#ambient-rain-pattern)" />}
        {weather === "snow" && <rect className="ambient-snow" width="1200" height="45" fill="url(#ambient-snow-pattern)" />}
        <path d="M0 360 Q170 318 300 360 T600 354 T900 363 T1200 349 V400H0Z" fill="#c6b995" opacity=".65" />
        <g fill="#548979" opacity=".8"><path d="M290 381q20-35 42-4 9-46 30-7 12-28 33 11Z"/><path d="M825 380q20-44 42-9 12-35 30-4 17-28 34 13Z"/></g>
        <g fill="#e4c5a5" opacity=".7"><ellipse cx="410" cy="374" rx="25" ry="8"/><ellipse cx="760" cy="369" rx="33" ry="10"/><ellipse cx="925" cy="382" rx="18" ry="6"/></g>
        <g className="ambient-plants" fill="none" stroke="#74b19b" strokeWidth="8" strokeLinecap="round"><path d="M70 400 Q40 320 66 265 M70 400 Q100 310 120 300 M1070 400 Q1100 310 1073 260 M1100 400 Q1110 340 1155 315"/></g>
        <g fill="#e2d4b8" opacity=".55"><circle cx="190" cy="326" r="3"/><circle cx="185" cy="298" r="5"/><circle cx="191" cy="263" r="3"/><circle cx="950" cy="310" r="4"/><circle cx="956" cy="285" r="2"/></g>
        {!day && <g className="ambient-fireflies" fill="#d7f4b1"><circle cx="250" cy="150" r="4"/><circle cx="500" cy="240" r="3"/><circle cx="800" cy="180" r="4"/><circle cx="1040" cy="280" r="3"/></g>}
    </>;
}

function Meadow({ day, weather }: SceneProps): JSX.Element {
    return <>
        <OutdoorSky day={day} weather={weather} precipitation={false} />
        <path d="M0 255 Q180 165 370 250 Q550 160 750 255 Q930 180 1200 245 V400H0Z" fill={day ? "#91a982" : "#506a66"} />
        <path d="M0 300 Q250 245 500 300 T1000 285 T1200 290 V400H0Z" fill={day ? "#688d6a" : "#375854"} />
        <g className="ambient-grass" fill="none" stroke={day ? "#b0c889" : "#84a085"} strokeLinecap="round" strokeWidth="4">
            {Array.from({ length: 42 }, (_, i) => <path key={i} d={`M${i * 30} 405 q${i % 2 ? 14 : -14} -45 ${i % 2 ? 8 : -8} -${55 + (i % 4) * 9}`} />)}
        </g>
        <g fill={day ? "#f0d39a" : "#d7cba8"}>{Array.from({ length: 19 }, (_, i) => <circle key={i} cx={25 + i * 64} cy={350 + i % 3 * 16} r={i % 2 ? 4 : 6}/>)}</g>
        {!day && <g className="ambient-fireflies" fill="#edf5a3"><circle cx="150" cy="260" r="4"/><circle cx="360" cy="315" r="3"/><circle cx="710" cy="245" r="4"/><circle cx="1000" cy="290" r="3"/></g>}
    </>;
}

function Cafe({ day, weather }: SceneProps): JSX.Element {
    return <>
        <rect width="1200" height="400" fill="url(#ambient-room)" />
        <rect x="493" y="30" width="456" height="250" rx="110" fill="#745549" />
        <g clipPath="url(#ambient-window)">
            <OutdoorSky day={day} weather={weather} precipitation={false} />
            <path d="M480 250 Q620 180 760 250 T1010 235 V290 H480Z" fill={day ? "#789b7d" : "#465e59"} />
        </g>
        <path d="M721 43v225 M505 172h432" stroke="#745549" strokeWidth="8"/>
        <rect x="464" y="267" width="515" height="18" rx="5" fill="#795749" />
        <g fill="#724f40" opacity=".65"><rect x="55" y="118" width="230" height="9" rx="3"/><rect x="70" y="98" width="18" height="20" rx="3"/><rect x="93" y="88" width="15" height="30" rx="3"/><path d="M135 105h31l-4 13h-23Z"/><circle cx="151" cy="91" r="13" fill="#718d70"/></g>
        <rect y="337" width="1200" height="63" fill="#77584a" />
        <path d="M0 337h1200" stroke="#523c36" strokeWidth="9" />
        <g className="ambient-cat"><path d="M188 336 Q155 315 168 270 Q176 250 198 247 L202 225 L222 239 Q243 232 260 240 L278 225 L281 253 Q304 279 292 320 L305 336Z" fill="#57433e"/><path d="M286 323 Q340 330 334 292" fill="none" stroke="#57433e" strokeWidth="15" strokeLinecap="round"/><path d="M210 265q6 5 12 0 M254 265q6 5 12 0" fill="none" stroke="#ebcead" strokeWidth="2" strokeLinecap="round"/><path d="M234 276l5 3 5-3" fill="#e5b69d"/></g>
        <g><ellipse cx="745" cy="333" rx="72" ry="7" fill="#563d35" opacity=".4"/><path d="M703 273h80l-8 53q-32 19-64 0Z" fill="#f1dfc4"/><path d="M783 284q36-2 28 20-5 12-29 10" fill="none" stroke="#f1dfc4" strokeWidth="8"/><ellipse cx="743" cy="274" rx="40" ry="8" fill="#f6e8d4"/><ellipse className="ambient-coffee" cx="743" cy="275" rx="34" ry="5" fill="#755042"/><path className="ambient-steam" d="M729 260q-12-13 0-23t0-22 M752 260q-12-13 0-23t0-22" stroke="#fff2d6" strokeWidth="3" fill="none" strokeLinecap="round"/></g>
        <g fill="#536e5a"><path d="M1000 338q-30-45-8-92 21 29 8 92 M1000 338q10-70 48-84 0 42-48 84"/><path d="M976 318h52l-7 30h-38Z" fill="#cc9b7c"/></g>
        {!day && <rect width="1200" height="400" fill="#1f2938" opacity=".2" />}
    </>;
}

export default function AmbientScenes({ day, weather, weatherKnown }: SceneProps & { weatherKnown: boolean }): JSX.Element {
    const [scene, setScene] = useState(0);
    const [paused, setPaused] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
    useEffect(() => {
        if (paused) return;
        const timer = window.setInterval(() => setScene((value) => (value + 1) % SCENES.length), 60000);
        return () => window.clearInterval(timer);
    }, [paused, scene]);

    return <section className="ambient-panel" aria-label="Ambient scenes">
        <div className="ambient-header">
            <div><div className="ambient-kicker">A LITTLE MOMENT OF CALM</div><h2>Somewhere to wander<span>.</span></h2><p>{weatherKnown ? `Inspired by your ${WEATHER_LABELS[weather]} ${day ? "day" : "night"}.` : "Inspired by your local time. Enable dock location for weather."}</p></div>
            <button type="button" className="ambient-pause" onClick={() => setPaused((value) => !value)} aria-pressed={paused}>{paused ? "Resume rotation" : "Pause rotation"}</button>
        </div>
        <div className="ambient-art" role="img" aria-label={`${SCENES[scene]}, ${day ? "daytime" : "nighttime"}${weatherKnown ? `, ${weather} weather` : ""}`}>
            <svg viewBox="0 0 1200 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
                <SceneDefinitions />
                {scene === 0 ? <Underwater day={day} weather={weather}/> : scene === 1 ? <Meadow day={day} weather={weather}/> : <Cafe day={day} weather={weather}/>}
            </svg>
            <AmbientCanvas scene={scene} day={day} weather={weather} />
            <div className="ambient-art-label" aria-hidden="true"><span>NOW WANDERING</span><strong>{SCENES[scene]}</strong></div>
        </div>
        <div className="ambient-tabs" role="group" aria-label="Choose an ambient scene">
            {SCENES.map((name, index) => <button key={name} type="button" aria-pressed={scene === index} onClick={() => setScene(index)}><span>0{index + 1}</span> {name}</button>)}
        </div>
    </section>;
}