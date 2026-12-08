import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  Bot,
  Compass,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Send,
} from 'lucide-react';
import { safeFetchJson } from '../../utils/safeApi';

interface GoogleMapsModuleProps {
  aiConfigured: boolean;
}

interface OsmPlace {
  id: string;
  name: string;
  address: string;
  category: string;
  lat: number;
  lng: number;
  osmUrl: string;
}

interface MapsAgentPlace {
  title: string;
  uri: string;
  reviewSnippets?: string[];
}

type TravelModeOption = 'driving' | 'walking' | 'cycling';

function createPinIcon(hex: string): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div style="width:18px;height:18px;border-radius:9999px;background:${hex};border:3px solid #ffffff;box-shadow:0 2px 8px rgba(0,0,0,0.45);"></div>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
    popupAnchor: [0, -10],
  });
}

export function GoogleMapsModule({ aiConfigured }: GoogleMapsModuleProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<OsmPlace[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [selectedPlace, setSelectedPlace] = useState<OsmPlace | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);

  const [routeOrigin, setRouteOrigin] = useState('Ferry Building, San Francisco');
  const [routeDestination, setRouteDestination] = useState('Golden Gate Bridge, San Francisco');
  const [travelMode, setTravelMode] = useState<TravelModeOption>('driving');
  const [isRouting, setIsRouting] = useState(false);
  const [routeSummary, setRouteSummary] = useState<{
    distanceKm: string;
    durationMins: number;
    steps: string[];
    error?: string;
  } | null>(null);

  const [agentPrompt, setAgentPrompt] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentAnswer, setAgentAnswer] = useState<string | null>(null);
  const [agentPlaces, setAgentPlaces] = useState<MapsAgentPlace[]>([]);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const placeMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const originMarkerRef = useRef<L.Marker | null>(null);
  const routePolylineRef = useRef<L.Polyline | null>(null);

  // Initialize OpenStreetMap + Leaflet instance
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [37.7749, -122.4194],
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update selected place marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedPlace) return;

    if (placeMarkerRef.current) {
      placeMarkerRef.current.remove();
    }
    const marker = L.marker([selectedPlace.lat, selectedPlace.lng], {
      icon: createPinIcon('#4F46E5'),
    })
      .addTo(map)
      .bindPopup(
        `<div style="font-size:12px;line-height:1.4"><strong>${selectedPlace.name}</strong><br/><span style="color:#475569">${selectedPlace.address}</span></div>`
      )
      .openPopup();
    placeMarkerRef.current = marker;
    map.setView([selectedPlace.lat, selectedPlace.lng], 14, { animate: true });
  }, [selectedPlace]);

  // Update user geolocation marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !userLocation) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }
    userMarkerRef.current = L.marker([userLocation.lat, userLocation.lng], {
      icon: createPinIcon('#10B981'),
    })
      .addTo(map)
      .bindPopup('<strong>Your Current Location</strong>');

    if (!selectedPlace) {
      map.setView([userLocation.lat, userLocation.lng], 13, { animate: true });
    }
  }, [userLocation, selectedPlace]);

  const searchPlacesBrowserOsm = async (q: string): Promise<OsmPlace[]> => {
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&q=${encodeURIComponent(
      q
    )}`;
    const res = await safeFetchJson<
      Array<{
        place_id?: number;
        display_name?: string;
        name?: string;
        type?: string;
        class?: string;
        lat?: string;
        lon?: string;
      }>
    >(url, { timeoutMs: 8000 });
    if (!res.ok || !Array.isArray(res.data)) return [];
    return res.data
      .filter((item) => item.lat && item.lon)
      .map((item) => ({
        id: String(item.place_id || `${item.lat},${item.lon}`),
        name: item.name || (item.display_name || '').split(',')[0] || q,
        address: item.display_name || q,
        category: item.type || item.class || 'place',
        lat: Number(item.lat),
        lng: Number(item.lon),
        osmUrl: `https://www.openstreetmap.org/?mlat=${item.lat}&mlon=${item.lon}#map=16/${item.lat}/${item.lon}`,
      }));
  };

  const handleSearchPlaces = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (!q || isSearching) return;
    setIsSearching(true);
    setSearchError(null);
    try {
      const res = await safeFetchJson<{ places?: OsmPlace[]; error?: string }>(
        `/api/maps/search?q=${encodeURIComponent(q)}`,
        { timeoutMs: 9000 }
      );
      let list: OsmPlace[] = [];
      if (res.ok && res.data?.places) {
        list = res.data.places;
      } else if (res.networkOrHtmlError || res.status >= 500) {
        list = await searchPlacesBrowserOsm(q);
      } else {
        setSearchError(res.error || 'Could not search places right now.');
        setSearchResults([]);
        return;
      }
      setSearchResults(list);
      if (list.length === 0) {
        setSearchError(`No OpenStreetMap matches found for "${q}". Try adding a city name.`);
      }
    } catch {
      setSearchError('Could not query OpenStreetMap search right now.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectPlace = (place: OsmPlace) => {
    setSelectedPlace(place);
    setRouteDestination(place.name || place.address);
    setSearchResults([]);
    setSearchQuery(place.name);
  };

  const handleRequestLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Geolocation is not supported in this browser.');
      return;
    }
    setGeoStatus('Requesting browser location permission...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setUserLocation(coords);
        setRouteOrigin(`${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`);
        setGeoStatus(`Location active (${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)})`);
      },
      () => {
        setGeoStatus('Location permission declined. Search and routing still work without it.');
      },
      { timeout: 8000 }
    );
  };

  const geocodeText = async (input: string): Promise<{ lat: number; lng: number; label: string } | null> => {
    const coordMatch = input.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
    if (coordMatch) {
      return {
        lat: Number(coordMatch[1]),
        lng: Number(coordMatch[2]),
        label: input.trim(),
      };
    }
    const res = await safeFetchJson<{ places?: OsmPlace[] }>(
      `/api/maps/search?q=${encodeURIComponent(input.trim())}`,
      { timeoutMs: 8000 }
    );
    const top = res.ok
      ? res.data?.places?.[0]
      : (await searchPlacesBrowserOsm(input.trim()))[0];
    return top ? { lat: top.lat, lng: top.lng, label: top.name } : null;
  };

  const fetchBrowserOsrmRoute = async (
    originPt: { lat: number; lng: number },
    destPt: { lat: number; lng: number }
  ) => {
    const profile = travelMode === 'walking' ? 'foot' : travelMode === 'cycling' ? 'bicycle' : 'driving';
    const url = `https://router.project-osrm.org/route/v1/${profile}/${originPt.lng},${originPt.lat};${destPt.lng},${destPt.lat}?overview=full&geometries=geojson&steps=true`;
    const res = await safeFetchJson<{
      routes?: Array<{
        distance?: number;
        duration?: number;
        geometry?: { coordinates?: Array<[number, number]> };
        legs?: Array<{
          steps?: Array<{
            name?: string;
            distance?: number;
            maneuver?: { type?: string; modifier?: string };
          }>;
        }>;
      }>;
    }>(url, { timeoutMs: 9000 });
    const route = res.data?.routes?.[0];
    if (!res.ok || !route) return null;
    return {
      distanceKm: ((route.distance ?? 0) / 1000).toFixed(2),
      durationMins: Math.max(1, Math.round((route.duration ?? 0) / 60)),
      coordinates: (route.geometry?.coordinates || []).map(([lon, lat]) => [lat, lon] as [number, number]),
      steps: (route.legs?.[0]?.steps || []).slice(0, 12).map((s) => {
        const action = [s.maneuver?.type, s.maneuver?.modifier].filter(Boolean).join(' ');
        const road = s.name ? ` onto ${s.name}` : '';
        const dist = s.distance ? ` (${Math.round(s.distance)}m)` : '';
        return `${action || 'Continue'}${road}${dist}`.trim();
      }),
    };
  };

  const handleCalculateRoute = async () => {
    if (!routeOrigin.trim() || !routeDestination.trim() || isRouting) return;
    setIsRouting(true);
    setRouteSummary(null);

    try {
      const [originPt, destPt] = await Promise.all([
        geocodeText(routeOrigin),
        geocodeText(routeDestination),
      ]);
      if (!originPt || !destPt) {
        setRouteSummary({
          distanceKm: '0',
          durationMins: 0,
          steps: [],
          error: 'Could not locate the origin or destination address. Include a city name.',
        });
        return;
      }

      const routeRes = await safeFetchJson<{
        distanceKm?: string;
        durationMins?: number;
        coordinates?: Array<[number, number]>;
        steps?: string[];
        error?: string;
      }>(
        `/api/maps/route?fromLat=${originPt.lat}&fromLon=${originPt.lng}&toLat=${destPt.lat}&toLon=${destPt.lng}&mode=${travelMode}`,
        { timeoutMs: 10000 }
      );

      let routeData = routeRes.ok ? routeRes.data : null;
      if ((!routeData || !routeData.coordinates?.length) && (routeRes.networkOrHtmlError || routeRes.status >= 500)) {
        routeData = await fetchBrowserOsrmRoute(originPt, destPt);
      }

      if (!routeData || !routeData.coordinates?.length) {
        setRouteSummary({
          distanceKm: '0',
          durationMins: 0,
          steps: [],
          error: routeRes.error || 'Unable to compute route.',
        });
        return;
      }

      const map = mapInstanceRef.current;
      if (map) {
        if (routePolylineRef.current) routePolylineRef.current.remove();
        if (originMarkerRef.current) originMarkerRef.current.remove();
        if (placeMarkerRef.current) placeMarkerRef.current.remove();

        originMarkerRef.current = L.marker([originPt.lat, originPt.lng], {
          icon: createPinIcon('#0EA5E9'),
        })
          .addTo(map)
          .bindPopup(`<strong>Start:</strong> ${originPt.label}`);

        placeMarkerRef.current = L.marker([destPt.lat, destPt.lng], {
          icon: createPinIcon('#4F46E5'),
        })
          .addTo(map)
          .bindPopup(`<strong>Destination:</strong> ${destPt.label}`);

        const poly = L.polyline(routeData.coordinates, {
          color: '#4F46E5',
          weight: 5,
          opacity: 0.9,
        }).addTo(map);
        routePolylineRef.current = poly;
        map.fitBounds(poly.getBounds(), { padding: [36, 36] });
      }

      setRouteSummary({
        distanceKm: routeData.distanceKm || '0',
        durationMins: routeData.durationMins || 1,
        steps: routeData.steps || [],
      });
    } catch {
      setRouteSummary({
        distanceKm: '0',
        durationMins: 0,
        steps: [],
        error: 'Could not compute route right now.',
      });
    } finally {
      setIsRouting(false);
    }
  };

  const runMapsAgent = async (overridePrompt?: string) => {
    const active = (overridePrompt ?? agentPrompt).trim();
    if (!active || agentLoading) return;
    if (overridePrompt) setAgentPrompt(overridePrompt);

    setAgentLoading(true);
    setAgentError(null);
    try {
      const bias = selectedPlace ? { lat: selectedPlace.lat, lng: selectedPlace.lng } : userLocation;
      const res = await safeFetchJson<{
        answer?: string;
        places?: MapsAgentPlace[];
        error?: string;
      }>('/api/maps-agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        timeoutMs: 12000,
        body: JSON.stringify({
          prompt: active,
          ...(bias ? { latLng: { latitude: bias.lat, longitude: bias.lng } } : {}),
        }),
      });

      if (res.ok && res.data?.answer) {
        setAgentAnswer(res.data.answer);
        setAgentPlaces(res.data.places ?? []);
        return;
      }

      const cleanQ = active.replace(/^(best|top|find|show|good|quiet|where|directions to)\s+/i, '').slice(0, 100);
      const osmFallback = await searchPlacesBrowserOsm(cleanQ || active);
      const mappedPlaces: MapsAgentPlace[] = osmFallback.slice(0, 4).map((p) => ({
        title: p.name,
        uri: p.osmUrl,
        reviewSnippets: [p.address],
      }));
      setAgentPlaces(mappedPlaces);
      setAgentAnswer(
        mappedPlaces.length > 0
          ? `Here are matching free OpenStreetMap locations for "${active}":\n\n${mappedPlaces
              .map((p, i) => `${i + 1}. ${p.title} — ${p.reviewSnippets?.[0] || ''}`)
              .join('\n')}`
          : 'Try searching a landmark, cafe, or city name using the OpenStreetMap search bar on the left.'
      );
    } catch {
      setAgentError('Could not reach OpenStreetMap lookup right now.');
    } finally {
      setAgentLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/30 dark:text-emerald-200">
        <strong>100% Free Interactive Maps &amp; Routing:</strong> Powered by{' '}
        <strong>OpenStreetMap + Leaflet + Nominatim Search + OSRM Routing</strong> — no API keys,
        no demo quota walls, and zero Cloud Billing required.
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Interactive OpenStreetMap & OSRM Directions */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Interactive Places &amp; Turn-by-Turn Routes
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Search any location worldwide via Nominatim and compute real road routes via OSRM.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRequestLocation}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-700 dark:border-slate-700 dark:bg-[#070C1D] dark:text-slate-200 cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Use My Location</span>
              </button>
            </div>

            {geoStatus && (
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">{geoStatus}</p>
            )}

            {/* Place Search Form */}
            <form onSubmit={(e) => void handleSearchPlaces(e)} className="relative mt-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search places, cafes, landmarks, or street addresses..."
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2.5 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching || !searchQuery.trim()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  {isSearching ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : 'Search'}
                </button>
              </div>

              {searchResults.length > 0 && (
                <ul className="absolute z-[1000] mt-1.5 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-700 dark:bg-[#0F1733]">
                  {searchResults.map((pl) => (
                    <li key={pl.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectPlace(pl)}
                        className="flex w-full items-start gap-2 border-b border-slate-100 px-3.5 py-2.5 text-left text-xs text-slate-800 hover:bg-indigo-50 last:border-none dark:border-slate-800 dark:text-slate-200 dark:hover:bg-indigo-600/20 cursor-pointer"
                      >
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-500" aria-hidden="true" />
                        <div>
                          <div className="font-semibold">{pl.name}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {pl.address}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </form>

            {searchError && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">{searchError}</p>
            )}

            {/* Leaflet Map Container */}
            <div
              ref={mapContainerRef}
              className="mt-4 h-[350px] w-full overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 z-0"
            />

            {selectedPlace && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-[#070C1D]">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {selectedPlace.name}
                  </div>
                  <div className="truncate text-slate-600 dark:text-slate-400">
                    {selectedPlace.address}
                  </div>
                </div>
                <a
                  href={selectedPlace.osmUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline dark:text-indigo-300 shrink-0"
                >
                  OpenStreetMap <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>
              </div>
            )}

            {/* Directions & OSRM Route Explorer */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#070C1D]">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-white">
                <Navigation className="h-4 w-4 text-indigo-600 dark:text-indigo-300" aria-hidden="true" />
                <span>Free OSRM Directions &amp; Route Explorer</span>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={routeOrigin}
                  onChange={(e) => setRouteOrigin(e.target.value)}
                  placeholder="Origin place or lat, lng"
                  aria-label="Route origin"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B1228] dark:text-white"
                />
                <input
                  type="text"
                  value={routeDestination}
                  onChange={(e) => setRouteDestination(e.target.value)}
                  placeholder="Destination place or lat, lng"
                  aria-label="Route destination"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0B1228] dark:text-white"
                />
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <select
                  value={travelMode}
                  onChange={(e) => setTravelMode(e.target.value as TravelModeOption)}
                  aria-label="Travel mode"
                  className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-[#0B1228] dark:text-slate-200"
                >
                  <option value="driving">Driving</option>
                  <option value="walking">Walking</option>
                  <option value="cycling">Cycling</option>
                </select>
                <button
                  type="button"
                  disabled={isRouting}
                  onClick={() => void handleCalculateRoute()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
                >
                  {isRouting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  <span>{isRouting ? 'Routing...' : 'Get Route'}</span>
                </button>
              </div>

              {routeSummary && (
                <div className="mt-3 space-y-2 rounded-lg border border-slate-200 bg-white p-3 text-xs dark:border-slate-800 dark:bg-[#0B1228]">
                  {routeSummary.error ? (
                    <span className="text-amber-700 dark:text-amber-300">{routeSummary.error}</span>
                  ) : (
                    <>
                      <div className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
                        Estimated distance: <strong>{routeSummary.distanceKm} km</strong> · Duration:{' '}
                        <strong>{routeSummary.durationMins} mins</strong> ({travelMode})
                      </div>
                      {routeSummary.steps.length > 0 && (
                        <ol className="max-h-36 list-decimal space-y-1 overflow-y-auto pl-4 text-[11px] text-slate-600 dark:text-slate-400">
                          {routeSummary.steps.map((st, idx) => (
                            <li key={`${st}-${idx}`}>{st}</li>
                          ))}
                        </ol>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Free OpenStreetMap + Gemini Maps Assistant */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1228]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <Bot className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                  Maps AI Assistant
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  OpenStreetMap lookup {aiConfigured ? '+ Free Gemini' : '(Free OSM Mode)'}
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runMapsAgent();
              }}
              className="mt-4 space-y-2.5"
            >
              <textarea
                rows={3}
                value={agentPrompt}
                onChange={(e) => setAgentPrompt(e.target.value)}
                placeholder="Ask for landmarks, scenic walking routes, neighborhoods, or trip tips..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-[#070C1D] dark:text-white"
              />
              <button
                type="submit"
                disabled={agentLoading || !agentPrompt.trim()}
                className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
              >
                {agentLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Searching OpenStreetMap &amp; AI...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Ask Maps AI Assistant</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                'Pike Place Market Seattle',
                'Half-day walking itinerary in San Francisco',
              ].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => void runMapsAgent(sample)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:border-indigo-400 dark:border-slate-800 dark:bg-[#070C1D] dark:text-slate-300 cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>

            {agentError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/30 dark:text-amber-200"
              >
                {agentError}
              </div>
            )}

            {agentAnswer && (
              <div className="mt-4 space-y-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  {agentAnswer}
                </div>

                {agentPlaces.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Matching OpenStreetMap Places ({agentPlaces.length})
                    </p>
                    {agentPlaces.map((pl, idx) => (
                      <a
                        key={`${pl.uri}-${idx}`}
                        href={pl.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-xl border border-slate-200 bg-slate-50 p-3 hover:border-indigo-400 dark:border-slate-800 dark:bg-[#070C1D]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            {pl.title}
                          </span>
                          <ExternalLink className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                        </div>
                        {pl.reviewSnippets && pl.reviewSnippets.length > 0 && (
                          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                            {pl.reviewSnippets[0]}
                          </p>
                        )}
                      </a>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
