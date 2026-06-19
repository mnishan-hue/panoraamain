import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plane, Satellite, Globe, Wifi, WifiOff, MapPin, ChevronUp, ChevronDown, Star, Zap, RefreshCw, ExternalLink, Camera, Search, Crosshair, X, Tv2 } from "lucide-react";
import { Link, useLocation } from "wouter";
import { PanoraaLogo } from "@/components/PanoraaLogo";
import { useAircraft } from "@/hooks/useAircraft";
import { useTle } from "@/hooks/useTle";
import { usePhoto } from "@/hooks/usePhoto";
import { useSubscription, isActiveSubscription } from "@/hooks/useSubscription";
import { useUserProfile } from "@/hooks/useUserProfile";
import { Renderer } from "@/lib/renderer";
import { DEFAULT_CONFIG, mergeConfig } from "@/lib/config";
import { EmergencyAlert } from "@/components/EmergencyAlert";
import type { Config } from "@/lib/config";
import type { Aircraft } from "@/lib/aircraft";

interface GeoResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

async function nominatimSearch(query: string): Promise<GeoResult[]> {
  if (!query.trim()) return [];
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5`,
      { headers: { "Accept": "application/json", "Accept-Language": "en" }, signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return [];
    return res.json() as Promise<GeoResult[]>;
  } catch { return []; }
}

async function reverseGeocode(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`,
      { headers: { "Accept": "application/json", "Accept-Language": "en" }, signal: AbortSignal.timeout(5000) }
    );
    if (!res.ok) return "Your Location";
    const data = await res.json() as { address?: { city?: string; town?: string; village?: string; county?: string; state?: string } };
    const a = data.address ?? {};
    return a.city ?? a.town ?? a.village ?? a.county ?? a.state ?? "Your Location";
  } catch { return "Your Location"; }
}

const DEFAULT_LAT = 19.0896;
const DEFAULT_LON = 72.8656;
const DEFAULT_GEO_NAME = "Mumbai";

const LS_LAT = "panoraa_lat";
const LS_LON = "panoraa_lon";
const LS_LABEL = "panoraa_label";

function loadPersistedLocation() {
  try {
    const lat = localStorage.getItem(LS_LAT);
    const lon = localStorage.getItem(LS_LON);
    const label = localStorage.getItem(LS_LABEL);
    if (lat && lon && label) return { lat: parseFloat(lat), lon: parseFloat(lon), label };
  } catch {}
  return null;
}

function saveLocation(lat: number, lon: number, label: string) {
  try {
    localStorage.setItem(LS_LAT, String(lat));
    localStorage.setItem(LS_LON, String(lon));
    localStorage.setItem(LS_LABEL, label);
  } catch {}
}

function formatAlt(ac: Aircraft): string {
  if (ac.onGround) return "GND";
  const a = ac.altBaro ?? ac.altGeom;
  if (a == null) return "—";
  return `${(a / 1000).toFixed(1)}k ft`;
}

function formatSpeed(ac: Aircraft): string {
  if (ac.gs == null) return "—";
  return `${Math.round(ac.gs)} kt`;
}

function formatFlight(ac: Aircraft): string {
  return ac.flight?.trim() || ac.hex.toUpperCase();
}

function AircraftRow({ ac, selected, onClick }: { ac: Aircraft; selected: boolean; onClick: () => void }) {
  const alt = ac.altBaro ?? ac.altGeom ?? 0;
  const color = alt > 30000 ? "text-purple-300" : alt > 10000 ? "text-blue-300" : alt > 4000 ? "text-teal-300" : "text-yellow-300";
  return (
    <button onClick={onClick}
      className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors rounded-xl hover:bg-white/[0.04] ${selected ? "bg-white/[0.06] border border-white/10" : ""}`}>
      <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center shrink-0">
        <Plane className={`w-4 h-4 ${color}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold font-['Space_Grotesk'] text-white">{formatFlight(ac)}</div>
        {ac.typeCode && <div className="text-xs text-white/40 font-mono">{ac.typeCode}</div>}
      </div>
      <div className="text-right">
        <div className={`text-xs font-mono ${color}`}>{formatAlt(ac)}</div>
        <div className="text-xs text-white/40 font-mono">{formatSpeed(ac)}</div>
      </div>
    </button>
  );
}

function SkyCanvasPanel({ lat, lon, tles, config }: { lat: number; lon: number; tles: ReturnType<typeof useTle>; config: Config }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const configRef = useRef(config);
  configRef.current = config;

  const { aircraft, connected } = useAircraft({ lat, lon, radiusMiles: config.radiusMiles, pollMs: 3000 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new Renderer(canvas, () => configRef.current);
    rendererRef.current = renderer;
    renderer.start();
    const handleResize = () => renderer.resize();
    window.addEventListener("resize", handleResize);
    return () => {
      renderer.stop();
      rendererRef.current = null;
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    if (rendererRef.current) rendererRef.current.setTles(tles);
  }, [tles]);

  useEffect(() => {
    if (rendererRef.current && aircraft.length) rendererRef.current.update(aircraft);
  }, [aircraft]);

  return (
    <div className="relative w-full h-full">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/60 backdrop-blur-md border border-white/10 rounded-full px-3 py-1.5">
        {connected
          ? <><Wifi className="w-3 h-3 text-green-400" /><span className="text-xs text-green-400 font-mono">LIVE</span></>
          : <><WifiOff className="w-3 h-3 text-red-400" /><span className="text-xs text-red-400 font-mono">OFFLINE</span></>}
      </div>
    </div>
  );
}

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Dashboard() {
  const persisted = loadPersistedLocation();
  const [lat, setLat] = useState(persisted?.lat ?? DEFAULT_LAT);
  const [lon, setLon] = useState(persisted?.lon ?? DEFAULT_LON);
  const [geoName, setGeoName] = useState(persisted?.label ?? DEFAULT_GEO_NAME);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState(false);
  const [selectedHex, setSelectedHex] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"alt" | "speed">("alt");
  const [sortAsc, setSortAsc] = useState(false);
  const [unit, setUnit] = useState<"km" | "mi">("km");
  const [radius, setRadius] = useState(50);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<GeoResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [trialActivating, setTrialActivating] = useState(false);
  const [trialMsg, setTrialMsg] = useState<string | null>(null);
  const searchDebounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [, setLocation] = useLocation();

  const radiusMilesForHook = unit === "km" ? radius / 1.60934 : radius;

  const tles = useTle();
  const { aircraft, count, connected, lastUpdate } = useAircraft({ lat, lon, radiusMiles: radiusMilesForHook, pollMs: 3000 });
  const subQuery = useSubscription();
  const hasActiveSub = isActiveSubscription(subQuery.data);
  const profileQuery = useUserProfile();

  // Guard: redirect to onboarding if user hasn't completed it yet
  useEffect(() => {
    const profile = profileQuery.data;
    if (profileQuery.isSuccess && profile && profile.onboardingCompleted !== "true") {
      setLocation("/onboarding");
    }
  }, [profileQuery.isSuccess, profileQuery.data, setLocation]);

  const activateTrial = useCallback(async () => {
    setTrialActivating(true);
    setTrialMsg(null);
    try {
      // Ensure user is provisioned first
      await fetch(`${BASE}/api/users/provision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({}),
      });
      const res = await fetch(`${BASE}/api/subscriptions/trial`, {
        method: "POST",
        credentials: "include",
      });
      if (res.status === 409) {
        setTrialMsg("Trial already used — upgrade to continue.");
      } else if (res.ok) {
        setTrialMsg("✓ 1-hour trial activated!");
        subQuery.refetch();
        setTimeout(() => setTrialMsg(null), 4000);
      } else {
        setTrialMsg("Could not activate trial. Try again.");
      }
    } catch {
      setTrialMsg("Network error. Please try again.");
    } finally {
      setTrialActivating(false);
    }
  }, [subQuery]);

  const selected = selectedHex ? aircraft.find((a) => a.hex === selectedHex) ?? null : null;
  const { photo } = usePhoto(selectedHex, selected?.registration ?? null);

  const config = mergeConfig(DEFAULT_CONFIG, {
    centerLat: lat,
    centerLon: lon,
    radiusMiles: radiusMilesForHook,
    fonts: { label: "Inter, system-ui, sans-serif", mono: "JetBrains Mono, ui-monospace, monospace" },
  });

  const handleSearch = useCallback((q: string) => {
    setSearchQuery(q);
    if (searchDebounce.current) clearTimeout(searchDebounce.current);
    if (!q.trim()) { setSearchResults([]); setSearchOpen(false); return; }
    searchDebounce.current = setTimeout(async () => {
      setSearchLoading(true);
      const results = await nominatimSearch(q);
      setSearchResults(results);
      setSearchOpen(results.length > 0);
      setSearchLoading(false);
    }, 350);
  }, []);

  const pickSearchResult = useCallback((r: GeoResult) => {
    const newLat = parseFloat(r.lat);
    const newLon = parseFloat(r.lon);
    const parts = r.display_name.split(",");
    const label = parts[0].trim();
    setLat(newLat);
    setLon(newLon);
    setGeoName(label);
    saveLocation(newLat, newLon, label);
    setSearchQuery("");
    setSearchResults([]);
    setSearchOpen(false);
    setSearchBarOpen(false);
  }, []);

  const requestGeo = useCallback(() => {
    setGeoLoading(true);
    setGeoError(false);
    navigator.geolocation?.getCurrentPosition(
      async (pos) => {
        const newLat = pos.coords.latitude;
        const newLon = pos.coords.longitude;
        setLat(newLat);
        setLon(newLon);
        const label = await reverseGeocode(newLat, newLon);
        setGeoName(label);
        setGeoLoading(false);
        saveLocation(newLat, newLon, label);
      },
      () => { setGeoLoading(false); setGeoError(true); },
      { timeout: 8000 }
    );
  }, []);

  useEffect(() => {
    if (!persisted) requestGeo();
  }, []);

  const toggleUnit = () => {
    setUnit((u) => {
      const next = u === "km" ? "mi" : "km";
      setRadius((r) => next === "mi"
        ? Math.max(1, Math.round(r / 1.60934))
        : Math.max(1, Math.round(r * 1.60934)));
      return next;
    });
  };

  const sorted = [...aircraft].sort((a, b) => {
    const va = sortBy === "alt" ? (a.altBaro ?? a.altGeom ?? 0) : (a.gs ?? 0);
    const vb = sortBy === "alt" ? (b.altBaro ?? b.altGeom ?? 0) : (b.gs ?? 0);
    return sortAsc ? va - vb : vb - va;
  });

  const toggleSort = (col: "alt" | "speed") => {
    if (sortBy === col) setSortAsc(!sortAsc);
    else { setSortBy(col); setSortAsc(false); }
  };

  const SortIcon = ({ col }: { col: "alt" | "speed" }) => sortBy === col
    ? (sortAsc ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />)
    : <ChevronDown className="w-3 h-3 opacity-20" />;

  return (
    <div className="h-screen bg-[#080b14] text-white flex flex-col overflow-hidden font-sans">
      <header className="flex items-center gap-4 px-5 py-3 border-b border-white/5 shrink-0 bg-[#080b14]/95 backdrop-blur-xl z-20">
        <Link href="/" className="flex items-center shrink-0">
          <PanoraaLogo size="xs" showName={false} />
        </Link>
        <div className="h-4 w-px bg-white/10 hidden sm:block" />
        <div className="flex items-center gap-2 text-sm text-white/60 relative">
          {searchBarOpen ? (
            <div className="relative flex items-center gap-1">
              <div className="relative">
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search city or place…"
                  value={searchQuery}
                  onChange={(e) => handleSearch(e.target.value)}
                  autoFocus
                  className="w-52 bg-white/5 border border-white/15 rounded-lg pl-7 pr-7 py-1 text-xs text-white placeholder-white/25 focus:outline-none focus:border-purple-500/50" />
                <Search className="absolute left-2 top-1.5 w-3 h-3 text-white/30" />
                {searchLoading && (
                  <div className="absolute right-2 top-1.5 w-3 h-3 border-2 border-purple-500/60 border-t-transparent rounded-full animate-spin" />
                )}
                {!searchLoading && searchQuery && (
                  <button onClick={() => { setSearchQuery(""); setSearchResults([]); setSearchOpen(false); }}
                    className="absolute right-2 top-1.5 text-white/30 hover:text-white/60 cursor-pointer text-[10px]">✕</button>
                )}
              </div>
              <button onClick={() => requestGeo()}
                title="Use my location"
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white/40 hover:text-white transition-colors cursor-pointer">
                <Crosshair className="w-3 h-3" />
              </button>
              <button onClick={() => { setSearchBarOpen(false); setSearchQuery(""); setSearchResults([]); setSearchOpen(false); }}
                className="p-1.5 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 text-white/40 hover:text-white transition-colors cursor-pointer">
                <X className="w-3 h-3" />
              </button>
              {searchOpen && searchResults.length > 0 && (
                <div className="absolute top-full left-0 mt-1.5 w-64 bg-[#0d1120] border border-white/10 rounded-xl overflow-hidden z-50 shadow-2xl">
                  {searchResults.map((r) => {
                    const parts = r.display_name.split(",");
                    const name = parts[0].trim();
                    const sub = parts.slice(1, 3).join(",").trim();
                    return (
                      <button key={r.place_id} onClick={() => pickSearchResult(r)}
                        className="w-full text-left px-3 py-2.5 hover:bg-white/5 transition-colors cursor-pointer border-b border-white/5 last:border-0">
                        <div className="text-xs text-white font-medium truncate">{name}</div>
                        <div className="text-[10px] text-white/30 truncate">{sub}</div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <button onClick={() => setSearchBarOpen(true)}
              className="flex items-center gap-1.5 hover:text-white/80 transition-colors cursor-pointer group">
              <MapPin className="w-3.5 h-3.5" />
              {geoLoading
                ? <span className="text-white/40 animate-pulse">Getting location…</span>
                : <span className="group-hover:text-white/80">{geoName}</span>}
              <Search className="w-3 h-3 opacity-0 group-hover:opacity-50 transition-opacity" />
            </button>
          )}
          {!searchBarOpen && (
            <>
              <span className="text-white/30">·</span>
              <span className="text-xs text-white/40 font-mono">
                {Math.abs(lat).toFixed(3)}°{lat >= 0 ? "N" : "S"}{" "}
                {Math.abs(lon).toFixed(3)}°{lon >= 0 ? "E" : "W"}
              </span>
            </>
          )}
          {geoError && !searchBarOpen && (
            <button onClick={requestGeo}
              className="text-xs text-yellow-400/70 hover:text-yellow-300 border border-yellow-500/20 bg-yellow-500/10 px-2 py-0.5 rounded-full transition-colors cursor-pointer">
              Allow location
            </button>
          )}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-white/50 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
            <Plane className="w-3.5 h-3.5" />
            <span className="font-mono font-bold text-white">{count}</span> aircraft
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-white/50 bg-white/5 border border-white/10 px-3 py-1.5 rounded-full">
            <Satellite className="w-3.5 h-3.5" />
            <span className="font-mono font-bold text-white">{tles.length}</span> TLEs
          </div>
          {!hasActiveSub && (
            <div className="relative hidden sm:block">
              <button
                onClick={activateTrial}
                disabled={trialActivating}
                className="text-xs font-semibold px-3 py-1.5 rounded-full border border-purple-500/40 bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {trialActivating
                  ? <><div className="w-3 h-3 border-2 border-purple-400/40 border-t-purple-400 rounded-full animate-spin" /> Activating…</>
                  : <><Zap className="w-3 h-3" /> Start Free Trial</>}
              </button>
              {trialMsg && (
                <div className="absolute top-full mt-2 right-0 whitespace-nowrap text-[11px] px-3 py-1.5 rounded-lg bg-[#0d1120] border border-white/10 text-white/70 shadow-xl z-50">
                  {trialMsg}
                </div>
              )}
            </div>
          )}
          <Link href="/sky"
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white px-4 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors shadow-[0_0_20px_-5px_rgba(139,92,246,0.5)]">
            <Zap className="w-3.5 h-3.5" /> Project
          </Link>
        </div>
      </header>

      <EmergencyAlert aircraft={aircraft} />

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 relative bg-black">
          <SkyCanvasPanel lat={lat} lon={lon} tles={tles} config={config} />
        </div>

        <aside className="w-[300px] shrink-0 border-l border-white/5 bg-[#080b14]/95 backdrop-blur-xl flex-col overflow-hidden hidden lg:flex">
          <div className="px-4 py-4 border-b border-white/5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-['Space_Grotesk'] font-bold text-sm text-white">Aircraft Nearby</h3>
              <div className="flex items-center gap-1 text-xs text-white/30">
                {connected
                  ? <><span className="relative flex h-1.5 w-1.5"><span className="animate-ping absolute h-full w-full rounded-full bg-green-500 opacity-75" /><span className="relative h-1.5 w-1.5 rounded-full bg-green-500 inline-flex" /></span><span className="text-green-400">Live</span></>
                  : <><RefreshCw className="w-3 h-3" /> Reconnecting</>}
                {lastUpdate > 0 && <span className="ml-1 opacity-50">{new Date(lastUpdate).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>}
              </div>
            </div>
            <div className="flex gap-2 text-xs">
              <button onClick={() => toggleSort("alt")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-colors ${sortBy === "alt" ? "bg-blue-500/20 text-blue-300 border border-blue-500/30" : "bg-white/5 text-white/50 border border-transparent hover:bg-white/10"}`}>
                Altitude <SortIcon col="alt" />
              </button>
              <button onClick={() => toggleSort("speed")}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-full transition-colors ${sortBy === "speed" ? "bg-blue-500/20 text-blue-300 border border-blue-500/30" : "bg-white/5 text-white/50 border border-transparent hover:bg-white/10"}`}>
                Speed <SortIcon col="speed" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
            {sorted.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-white/30 gap-3">
                <Globe className="w-10 h-10 opacity-30" />
                <span className="text-sm">{connected ? "No aircraft in range" : "Connecting…"}</span>
              </div>
            ) : (
              sorted.map((ac) => (
                <AircraftRow key={ac.hex} ac={ac} selected={ac.hex === selectedHex}
                  onClick={() => setSelectedHex(ac.hex === selectedHex ? null : ac.hex)} />
              ))
            )}
          </div>

          <AnimatePresence>
            {selected && (
              <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 40, opacity: 0 }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
                className="border-t border-white/10 bg-[#0c1022] shrink-0 overflow-y-auto max-h-[60%]">

                {photo?.url && (
                  <div className="relative w-full h-32 overflow-hidden">
                    <img src={photo.url} alt={formatFlight(selected)}
                      className="w-full h-full object-cover opacity-80" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c1022] to-transparent" />
                    {photo.photographer && (
                      <div className="absolute bottom-2 right-2 flex items-center gap-1 text-[10px] text-white/40">
                        <Camera className="w-2.5 h-2.5" />
                        {photo.photographer}
                        {photo.link && (
                          <a href={photo.link} target="_blank" rel="noreferrer" className="hover:text-white/70">
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div className="p-5">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <div className="font-['Space_Grotesk'] font-bold text-white text-xl">{formatFlight(selected)}</div>
                      {selected.airline && <div className="text-xs text-white/50">{selected.airline}</div>}
                    </div>
                    <button onClick={() => setSelectedHex(null)}
                      className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50 text-xs cursor-pointer">✕</button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Altitude", value: formatAlt(selected) },
                      { label: "Speed", value: formatSpeed(selected) },
                      { label: "Type", value: selected.typeName ?? selected.typeCode ?? "—" },
                      { label: "Reg", value: selected.registration ?? "—" },
                      { label: "Track", value: selected.track != null ? `${selected.track}°` : "—" },
                      { label: "Squawk", value: selected.squawk ?? "—", highlight: selected.squawk && ["7700","7600","7500"].includes(selected.squawk) },
                    ].map(({ label, value, highlight }) => (
                      <div key={label} className={`rounded-xl p-3 ${highlight ? "bg-red-500/20 border border-red-500/30" : "bg-white/5"}`}>
                        <div className={`text-xs mb-1 ${highlight ? "text-red-400" : "text-white/40"}`}>{label}</div>
                        <div className={`text-sm font-mono font-bold ${highlight ? "text-red-300" : "text-white"}`}>{value}</div>
                      </div>
                    ))}
                  </div>

                  {selected.origin && selected.destination && (
                    <div className="mt-3 bg-blue-500/10 border border-blue-500/20 rounded-xl p-3 text-sm">
                      <div className="text-xs text-blue-400/70 mb-1 font-medium uppercase tracking-wide">Route</div>
                      <div className="text-white font-bold font-['Space_Grotesk']">{selected.origin} → {selected.destination}</div>
                      {selected.destName && <div className="text-xs text-white/50 mt-1">{selected.destName}</div>}
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="border-t border-white/5 p-4 shrink-0">
            {/* Ceiling Mode — dedicated prominent toggle */}
            <button
              onClick={() => setRadius(radius <= 5 ? 50 : 5)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all border cursor-pointer mb-3 group ${
                radius <= 5
                  ? "bg-teal-500/15 border-teal-500/40 text-teal-300 shadow-[0_0_14px_-3px_rgba(20,184,166,0.5)]"
                  : "bg-white/5 border-white/10 text-white/50 hover:bg-white/10 hover:text-white/80 hover:border-white/20"
              }`}
            >
              <Tv2 className={`w-4 h-4 flex-shrink-0 transition-colors ${radius <= 5 ? "text-teal-400" : "text-white/40 group-hover:text-white/70"}`} />
              <div className="flex-1 text-left">
                <div className="leading-tight">Ceiling Mode</div>
                <div className={`text-[10px] font-normal mt-0.5 leading-tight ${radius <= 5 ? "text-teal-400/70" : "text-white/30"}`}>
                  {radius <= 5 ? "Active · aircraft directly above you" : "Project your sky onto your ceiling"}
                </div>
              </div>
              {radius <= 5 && (
                <span className="w-2 h-2 rounded-full bg-teal-400 animate-pulse flex-shrink-0" />
              )}
            </button>

            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-white/50">Radius</span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold text-white">{radius} {unit}</span>
                <button onClick={toggleUnit}
                  className="text-xs px-2 py-0.5 rounded-full bg-white/10 border border-white/10 text-white/50 hover:bg-white/20 hover:text-white transition-colors cursor-pointer font-mono">
                  {unit === "km" ? "→ mi" : "→ km"}
                </button>
              </div>
            </div>
            <input type="range"
              min={1}
              max={unit === "km" ? 100 : 62}
              step={1}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
              className="w-full h-1 rounded-full appearance-none bg-white/10 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:h-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500" />
            <div className="flex gap-1 pt-0.5">
              {(unit === "km" ? [5, 10, 25, 50, 100] : [5, 10, 25, 40, 62]).map((v) => (
                <button key={v} onClick={() => setRadius(v)}
                  className={`flex-1 py-1 rounded-lg text-[10px] font-mono font-bold transition-colors cursor-pointer border ${
                    radius === v ? "bg-blue-500/30 border-blue-500/50 text-blue-300" : "bg-white/5 border-white/5 text-white/30 hover:bg-white/10 hover:text-white/60"
                  }`}>
                  {v}
                </button>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
