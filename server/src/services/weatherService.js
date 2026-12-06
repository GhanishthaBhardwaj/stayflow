const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const CACHE_MS = 30 * 60 * 1000;
const cache = new Map();

const unavailable = () => new ApiError(503, 'Weather is not available right now');

const getWeather = async (destination) => {
  const { lat, lng } = destination.location || {};
  if (lat === undefined || lng === undefined) throw new ApiError(404, 'This destination has no coordinates');
  if (!env.openWeatherKey) throw unavailable();

  const cached = cache.get(destination.slug);
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.weather;

  const url = `${env.openWeatherUrl}/weather?lat=${lat}&lon=${lng}&units=metric&appid=${env.openWeatherKey}`;
  const response = await fetch(url).catch(() => null);
  if (!response || !response.ok) throw unavailable();

  const body = await response.json();
  const weather = {
    temperature: Math.round(body.main.temp),
    condition: body.weather[0].main,
    description: body.weather[0].description,
    icon: body.weather[0].icon,
    humidity: body.main.humidity,
  };
  cache.set(destination.slug, { at: Date.now(), weather });
  return weather;
};

const clearCache = () => cache.clear();

module.exports = { getWeather, clearCache };
