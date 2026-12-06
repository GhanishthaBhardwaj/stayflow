import useFetch from '../hooks/useFetch';
import { getWeather } from '../api/destinations';

export default function WeatherCard({ slug, name }) {
  const { data, loading, error } = useFetch(() => getWeather(slug), [slug]);
  const weather = data?.weather;

  return (
    <div className="px-7 py-6 bg-sand rounded-lg" aria-live="polite">
      <p className="eyebrow">Weather in {name} now</p>
      {loading && <div className="skeleton rounded h-8 w-40 mt-3" role="status" aria-label="Loading weather" />}
      {!loading && error && <p className="mt-1.5 text-mut">Weather unavailable</p>}
      {weather && (
        <div className="flex items-center gap-4 mt-1.5">
          <img src={`https://openweathermap.org/img/wn/${weather.icon}@2x.png`} alt="" width="56" height="56" />
          <div>
            <p className="serif text-[30px] leading-none">{weather.temperature}°C</p>
            <p className="text-[13px] text-mut mt-1 capitalize">{weather.description} · Humidity {weather.humidity}%</p>
          </div>
        </div>
      )}
    </div>
  );
}
