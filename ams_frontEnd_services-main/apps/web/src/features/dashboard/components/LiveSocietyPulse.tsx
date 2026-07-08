import { useEffect, useState } from "react";
import { Skeleton } from "@ams/ui";
import {
  Thermometer, Wind, Droplets, Cloud, Sun, CloudRain, CloudSnow,
  Megaphone, Pin, Clock, ChevronRight, Wifi, WifiOff
} from "lucide-react";

// ── Types ──────────────────────────────────────────────────────────────────

interface WeatherData {
  temp: number;
  feelsLike: number;
  humidity: number;
  windSpeed: number;
  condition: string;
  conditionCode: number;
  city: string;
}

interface Notice {
  id: string;
  title: string;
  category: "maintenance" | "event" | "alert" | "info";
  createdAt: Date;
  urgent: boolean;
}

interface Props {
  societyCity?: string;
  societyName?: string;
  noticesApiUrl?: string;
}

// ── Static mock notices (fallback while API loads or on error) ──────────────

const MOCK_NOTICES: Notice[] = [
  {
    id: "n1",
    title: "Water supply shutdown — Block A, B (11 PM–4 AM)",
    category: "maintenance",
    createdAt: new Date(Date.now() - 2 * 3600_000),
    urgent: true,
  },
  {
    id: "n2",
    title: "Society AGM scheduled for 29 June at Community Hall",
    category: "event",
    createdAt: new Date(Date.now() - 6 * 3600_000),
    urgent: false,
  },
  {
    id: "n3",
    title: "Lift maintenance — Tower C lift #2 out of service",
    category: "maintenance",
    createdAt: new Date(Date.now() - 18 * 3600_000),
    urgent: false,
  },
  {
    id: "n4",
    title: "New parking policy effective from 1 July 2026",
    category: "info",
    createdAt: new Date(Date.now() - 36 * 3600_000),
    urgent: false,
  },
];

// ── WMO weather code → human label + icon ──────────────────────────────────

function weatherIcon(code: number): { label: string; Icon: typeof Sun } {
  if (code === 0)  return { label: "Clear sky",     Icon: Sun       };
  if (code <= 3)   return { label: "Partly cloudy", Icon: Cloud     };
  if (code <= 48)  return { label: "Foggy",         Icon: Cloud     };
  if (code <= 67)  return { label: "Rainy",         Icon: CloudRain };
  if (code <= 77)  return { label: "Snowy",         Icon: CloudSnow };
  if (code <= 82)  return { label: "Rain showers",  Icon: CloudRain };
  if (code <= 99)  return { label: "Thunderstorm",  Icon: CloudRain };
  return                  { label: "Unknown",       Icon: Cloud     };
}

// ── Notice styling ─────────────────────────────────────────────────────────

const categoryStyle: Record<Notice["category"], { badge: string; dot: string }> = {
  maintenance: { badge: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400", dot: "bg-amber-500" },
  event:       { badge: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400",     dot: "bg-blue-500"  },
  alert:       { badge: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400",         dot: "bg-red-500"   },
  info:        { badge: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400", dot: "bg-slate-400" },
};

function timeAgo(date: Date): string {
  const diff = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (diff < 60)   return `${diff}m ago`;
  if (diff < 1440) return `${Math.floor(diff / 60)}h ago`;
  return `${Math.floor(diff / 1440)}d ago`;
}

// ── Open-Meteo fetch (free, no API key needed) ─────────────────────────────

const CITY_COORDS: Record<string, [number, number]> = {
  "coimbatore": [11.0168, 76.9558],
  "chennai":    [13.0827, 80.2707],
  "bangalore":  [12.9716, 77.5946],
  "hyderabad":  [17.3850, 78.4867],
  "mumbai":     [19.0760, 72.8777],
  "delhi":      [28.7041, 77.1025],
  "pune":       [18.5204, 73.8567],
  "kolkata":    [22.5726, 88.3639],
};

async function fetchWeather(city: string): Promise<WeatherData> {
  const key = city.toLowerCase().trim();
  const [lat, lon] = CITY_COORDS[key] ?? [11.0168, 76.9558];

  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code` +
    `&wind_speed_unit=kmh&temperature_unit=celsius&timezone=Asia%2FKolkata`;

  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error("Weather API error");
  const json = await res.json();
  const cur  = json.current;

  return {
    temp:          Math.round(cur.temperature_2m),
    feelsLike:     Math.round(cur.apparent_temperature),
    humidity:      cur.relative_humidity_2m,
    windSpeed:     Math.round(cur.wind_speed_10m),
    condition:     weatherIcon(cur.weather_code).label,
    conditionCode: cur.weather_code,
    city,
  };
}

// ── Main component ─────────────────────────────────────────────────────────

export function LiveSocietyPulse({
  societyCity  = "Coimbatore",
  societyName  = "Society",
  noticesApiUrl,
}: Props) {
  const [weather,        setWeather]        = useState<WeatherData | null>(null);
  const [weatherError,   setWeatherError]   = useState(false);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [notices,        setNotices]        = useState<Notice[]>(MOCK_NOTICES);
  const [activeTab,      setActiveTab]      = useState<"weather" | "notices">("weather");
  const [,               setTick]           = useState(0);

  // Live clock tick
  useEffect(() => {
    const t = setInterval(() => setTick(n => n + 1), 60_000);
    return () => clearInterval(t);
  }, []);

  // Weather fetch
  useEffect(() => {
    let cancelled = false;
    setWeatherLoading(true);
    setWeatherError(false);

    fetchWeather(societyCity)
      .then(data => { if (!cancelled) { setWeather(data); setWeatherLoading(false); } })
      .catch(()  => { if (!cancelled) { setWeatherError(true); setWeatherLoading(false); } });

    return () => { cancelled = true; };
  }, [societyCity]);

  // Notices fetch (optional)
  useEffect(() => {
    if (!noticesApiUrl) return;
    fetch(noticesApiUrl)
      .then(r => r.json())
      .then(json => {
        const raw = Array.isArray(json) ? json : (json.data ?? []);
        if (raw.length > 0) {
          setNotices(
            raw.slice(0, 4).map((n: Record<string, unknown>) => ({
              id:        String(n.id ?? n.notice_id ?? Math.random()),
              title:     String(n.title ?? n.subject ?? "Untitled"),
              category:  (["maintenance", "event", "alert", "info"].includes(String(n.category))
                          ? n.category
                          : "info") as Notice["category"],
              createdAt: new Date(String(n.created_at ?? Date.now())),
              urgent:    Boolean(n.is_urgent ?? n.urgent ?? false),
            }))
          );
        }
      })
      .catch(() => { /* keep mock notices on error */ });
  }, [noticesApiUrl]);

  const now  = new Date();
  const time = now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const date = now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });

  const { Icon: WeatherIcon } = weather
    ? weatherIcon(weather.conditionCode)
    : { Icon: Sun };

  return (
    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/50 overflow-hidden">

      {/* Header row: tabs + live clock */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <div className="flex gap-1">
          {(["weather", "notices"] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                activeTab === tab
                  ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-slate-50"
                  : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              }`}
            >
              {tab === "weather" ? "🌤 Weather" : "📌 Notices"}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
          <Clock size={11} />
          <span className="tabular-nums font-medium">{time}</span>
          <span className="hidden sm:inline">· {date}</span>
        </div>
      </div>

      {/* Weather panel */}
      {activeTab === "weather" && (
        <div className="px-3 pb-3">
          {weatherLoading ? (
            <div className="space-y-2 py-2">
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-4 w-48" />
              <Skeleton className="h-4 w-40" />
            </div>
          ) : weatherError ? (
            <div className="flex flex-col items-center gap-1 py-4 text-center">
              <WifiOff size={22} className="text-slate-300 dark:text-slate-600" />
              <p className="text-xs text-slate-400">Weather unavailable</p>
              <p className="text-[11px] text-slate-300 dark:text-slate-600">Check internet connection</p>
            </div>
          ) : weather ? (
            <div>
              {/* Big temp row */}
              <div className="flex items-end justify-between">
                <div className="flex items-end gap-2">
                  <WeatherIcon size={32} className="mb-0.5 text-amber-400" strokeWidth={1.5} />
                  <div>
                    <p className="text-3xl font-bold text-slate-900 dark:text-slate-50 tabular-nums leading-none">
                      {weather.temp}°C
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{weather.condition}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">{weather.city}</p>
                  <div className="flex items-center justify-end gap-0.5 mt-0.5">
                    <Wifi size={9} className="text-green-400" />
                    <p className="text-[10px] text-green-500">Live</p>
                  </div>
                </div>
              </div>

              {/* Stat pills */}
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                {[
                  { Icon: Thermometer, label: "Feels like", value: `${weather.feelsLike}°C`      },
                  { Icon: Droplets,    label: "Humidity",   value: `${weather.humidity}%`         },
                  { Icon: Wind,        label: "Wind",       value: `${weather.windSpeed} km/h`    },
                ].map(({ Icon, label, value }) => (
                  <div
                    key={label}
                    className="flex flex-col items-center rounded-lg bg-white p-2 text-center shadow-sm dark:bg-slate-800"
                  >
                    <Icon size={13} className="text-slate-400" />
                    <p className="mt-1 text-[10px] font-semibold tabular-nums text-slate-700 dark:text-slate-200">{value}</p>
                    <p className="text-[9px] text-slate-400">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Notices panel */}
      {activeTab === "notices" && (
        <div className="px-3 pb-3 space-y-1.5">
          {notices.length === 0 ? (
            <div className="flex flex-col items-center gap-1 py-4 text-center">
              <Pin size={18} className="text-slate-300 dark:text-slate-600" />
              <p className="text-xs text-slate-400">No active notices</p>
            </div>
          ) : (
            notices.map(notice => {
              const style = categoryStyle[notice.category];
              return (
                <div
                  key={notice.id}
                  className="group flex items-start gap-2 rounded-lg bg-white px-2.5 py-2 shadow-sm transition-colors hover:bg-slate-50 cursor-pointer dark:bg-slate-800 dark:hover:bg-slate-700"
                >
                  <span
                    className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${style.dot} ${notice.urgent ? "animate-pulse" : ""}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {notice.urgent && (
                        <span className="rounded-sm bg-red-100 px-1 py-px text-[9px] font-bold uppercase tracking-wide text-red-600 dark:bg-red-950 dark:text-red-400">
                          URGENT
                        </span>
                      )}
                      <span className={`rounded-sm px-1.5 py-px text-[9px] font-semibold uppercase tracking-wide ${style.badge}`}>
                        {notice.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-700 dark:text-slate-300 line-clamp-2">
                      {notice.title}
                    </p>
                    <p className="mt-0.5 text-[10px] text-slate-400">{timeAgo(notice.createdAt)}</p>
                  </div>
                  <ChevronRight size={11} className="mt-1 shrink-0 text-slate-300 group-hover:text-slate-400 transition-colors" />
                </div>
              );
            })
          )}

          {/* Footer link */}
          <a
            href="/compliance/notices"
            className="flex items-center justify-center gap-1 pt-1 text-[11px] font-semibold text-indigo-500 hover:text-indigo-600 transition-colors"
          >
            <Megaphone size={11} />
            View all notices
            <ChevronRight size={10} />
          </a>
        </div>
      )}
    </div>
  );
}
