"use strict";

const cache = new Map();
const pending = new Map();
const MAX_CACHE = 100;
const TTL = 5 * 60 * 1000;
let month = "";
let requests = 0;

function serviceError(status, message) {
  return Object.assign(new Error(message), { status });
}

async function request(params) {
  if (process.env.FLIGHT_PROVIDER !== "serpapi" || !process.env.SERPAPI_KEY) {
    throw serviceError(503, "Flight search is not configured.");
  }
  const key = JSON.stringify(params);
  const existing = cache.get(key);
  if (existing && existing.expires > Date.now()) return existing.data;
  if (pending.has(key)) return pending.get(key);

  // Development safeguard: per-process monthly cap, reset on process restart.
  // Production should use a shared persistent quota/rate limiter.
  const currentMonth = new Date().toISOString().slice(0, 7);
  if (month !== currentMonth) { month = currentMonth; requests = 0; }
  const cap = Number(process.env.FLIGHT_TEST_REQUEST_LIMIT || 200);
  if (!Number.isInteger(cap) || cap < 1 || requests >= cap) {
    throw serviceError(429, "Flight search test limit reached.");
  }
  requests++;
  const task = (async () => {
    const url = new URL("https://serpapi.com/search.json");
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
    }
    url.searchParams.set("api_key", process.env.SERPAPI_KEY);
    let response, data;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(35000) });
      data = await response.json();
    } catch {
      throw serviceError(502, "Flight provider did not respond. Please try again.");
    }
    if (response.status === 429) throw serviceError(429, "Flight provider search limit reached.");
    if (!response.ok || data.error || data.search_metadata?.status === "Error") {
      throw serviceError(502, "Flight provider could not complete this search.");
    }
    if (data.search_metadata?.status !== "Success") {
      throw serviceError(502, "Flight search is not ready. Please try again.");
    }
    if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
    cache.set(key, { data, expires: Date.now() + TTL });
    return data;
  })();
  pending.set(key, task);
  try { return await task; } finally { pending.delete(key); }
}

async function airports(q) {
  const data = await request({
    engine: "google_flights_autocomplete", q, hl: "en", gl: "in", exclude_regions: true,
  });
  const airports = new Map();
  for (const location of data.suggestions || []) {
    for (const airport of location.airports || []) {
      if (!/^[A-Z]{3}$/.test(airport.id || "")) continue;
      airports.set(airport.id, {
        code: airport.id, name: airport.name, city: airport.city || location.name,
      });
    }
  }
  return Array.from(airports.values()).slice(0, 30);
}

function normalizeFlight(f, group) {
  const segments = (f.flights || []).map(s => ({
    airline: s.airline || null, airline_logo: s.airline_logo || null,
    flight_number: s.flight_number || null, departure_airport: s.departure_airport,
    arrival_airport: s.arrival_airport, duration: s.duration ?? null,
    aircraft: s.airplane || null, cabin_class: s.travel_class || null,
    legroom: s.legroom || null, extensions: Array.isArray(s.extensions) ? s.extensions : [],
  }));
  if (!segments.length) return null;
  return {
    group, airline: segments[0].airline, airline_logo: f.airline_logo || segments[0].airline_logo,
    departure_airport: segments[0].departure_airport,
    arrival_airport: segments[segments.length - 1].arrival_airport,
    duration: f.total_duration ?? null, stops: segments.length - 1,
    price: typeof f.price === "number" && Number.isFinite(f.price) ? f.price : null,
    currency: "INR", trip_type: f.type || null, segments,
    layovers: Array.isArray(f.layovers) ? f.layovers : [],
    extensions: Array.isArray(f.extensions) ? f.extensions : [],
    departure_token: f.departure_token || null,
    booking_token: f.booking_token || null,
  };
}

async function search(input) {
  const params = {
    engine: "google_flights", departure_id: input.origin, arrival_id: input.destination,
    outbound_date: input.departure_date, type: input.trip_type === "round_trip" ? 1 : 2,
    return_date: input.return_date, travel_class: input.cabin_class,
    adults: input.adults, children: input.children, infants_on_lap: input.infants,
    currency: "INR", gl: "in", hl: "en", departure_token: input.departure_token,
  };
  const data = await request(params);
  const flights = [
    ...(data.best_flights || []).map(f => normalizeFlight(f, "best")),
    ...(data.other_flights || []).map(f => normalizeFlight(f, "other")),
  ].filter(Boolean);
  return {
    provider: "serpapi",
    stage: input.trip_type === "one_way" ? "one_way" : input.departure_token ? "return" : "outbound",
    total: flights.length, flights,
  };
}

module.exports = { airports, search };
