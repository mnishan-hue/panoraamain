import { useState, useEffect, useCallback, useRef } from "react";
import * as satellite from "satellite.js";
import { Satellite as SatIcon, Clock, Bell, BellOff, ChevronDown, ChevronUp, X, MapPin } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const ISS_NORAD_ID = 25544;

interface PassInfo {
  rise: Date;
  peak: Date;
  set: Date;
  maxElevation: number;
  riseAzimuth: number;
  setAzimuth: number;
  duration: number;
}

function azimuthLabel(deg: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return "NOW";
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, "0")}m`;
  if (m > 0) return `${m}m ${s.toString().padStart(2, "0")}s`;
  return `${s}s`;
}

function getLookAngles(satrec: satellite.SatRec, observerGd: satellite.GeodeticLocation, date: Date) {
  const posVel = satellite.propagate(satrec, date);
  if (!posVel) return null;
  const pos = posVel.position;
  if (!pos || typeof pos === "boolean") return null;
  const gmst = satellite.gstime(date);
  const posEcf = satellite.eciToEcf(pos as satellite.EciVec3<number>, gmst);
  const look = satellite.ecfToLookAngles(observerGd, posEcf);
  return {
    el: satellite.radiansToDegrees(look.elevation),
    az: (satellite.radiansToDegrees(look.azimuth) + 360) % 360,
  };
}

function predictPasses(satrec: satellite.SatRec, lat: number, lon: number): PassInfo[] {
  const passes: PassInfo[] = [];
  const observerGd: satellite.GeodeticLocation = {
    latitude: satellite.degreesToRadians(lat),
    longitude: satellite.degreesToRadians(lon),
    height: 0, // km above sea level
  };

  const stepMs = 30_000; // 30s steps
  const windowMs = 4 * 24 * 60 * 60 * 1000; // 4 days
  const startMs = Date.now() - 5 * 60 * 1000; // start 5 min back in case we're mid-pass

  let prevEl = -90;
  let inPass = false;
  let riseMs = 0;
  let riseAz = 0;
  let peakEl = 0;
  let peakMs = 0;

  for (let ms = startMs; ms <= startMs + windowMs; ms += stepMs) {
    const d = new Date(ms);
    const look = getLookAngles(satrec, observerGd, d);
    if (!look) { prevEl = -90; continue; }
    const { el, az } = look;

    if (!inPass && el > 0 && prevEl <= 0) {
      // Entered horizon — binary-refine the rise
      let lo = ms - stepMs;
      let hi = ms;
      for (let k = 0; k < 8; k++) {
        const mid = Math.round((lo + hi) / 2);
        const lk = getLookAngles(satrec, observerGd, new Date(mid));
        if (lk && lk.el > 0) hi = mid; else lo = mid;
      }
      inPass = true;
      riseMs = hi;
      riseAz = getLookAngles(satrec, observerGd, new Date(hi))?.az ?? az;
      peakEl = el;
      peakMs = ms;
    }

    if (inPass && el > peakEl) {
      peakEl = el;
      peakMs = ms;
    }

    if (inPass && el <= 0 && prevEl > 0) {
      // Exited horizon — binary-refine the set
      let lo = ms - stepMs;
      let hi = ms;
      for (let k = 0; k < 8; k++) {
        const mid = Math.round((lo + hi) / 2);
        const lk = getLookAngles(satrec, observerGd, new Date(mid));
        if (lk && lk.el > 0) lo = mid; else hi = mid;
      }
      const setMs = lo;
      const setAz = getLookAngles(satrec, observerGd, new Date(setMs))?.az ?? az;

      if (peakEl >= 5) {
        passes.push({
          rise: new Date(riseMs),
          peak: new Date(peakMs),
          set: new Date(setMs),
          maxElevation: peakEl,
          riseAzimuth: riseAz,
          setAzimuth: setAz,
          duration: Math.round((setMs - riseMs) / 1000),
        });
        if (passes.length >= 5) break;
      }
      inPass = false;
      peakEl = 0;
    }

    prevEl = el;
  }

  console.log(`[ISS] Found ${passes.length} passes for (${lat.toFixed(2)}, ${lon.toFixed(2)})`);
  if (passes.length > 0) {
    console.log(`[ISS] Next pass: ${passes[0].rise.toLocaleString()} peak=${passes[0].maxElevation.toFixed(1)}°`);
  }
  return passes;
}

export default function IssPassAlert() {
  const [passes, setPasses] = useState<PassInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState("");
  const [notifEnabled, setNotifEnabled] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const notifFiredRef = useRef(false);

  const locationLabel = localStorage.getItem("panoraa_label") || "Mumbai";
  const lat = parseFloat(localStorage.getItem("panoraa_lat") || "19.0896");
  const lon = parseFloat(localStorage.getItem("panoraa_lon") || "72.8656");

  const fetchAndPredict = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/tle");
      if (!res.ok) throw new Error(`TLE fetch failed: ${res.status}`);
      const data: Array<{ name: string; line1: string; line2: string; noradId: number }> = await res.json();
      console.log("[ISS] Fetched", data.length, "TLEs");
      const issTle = data.find((t) => t.noradId === ISS_NORAD_ID);
      if (!issTle) {
        // Try fallback by name
        const byName = data.find((t) => t.name.includes("ISS") || t.name.includes("ZARYA") || t.name.includes("SPACE STATION"));
        if (!byName) throw new Error("ISS TLE not found in dataset");
        console.log("[ISS] Found by name:", byName.name, "noradId:", byName.noradId);
        const satrec = satellite.twoline2satrec(byName.line1, byName.line2);
        const found = predictPasses(satrec, lat, lon);
        setPasses(found);
      } else {
        console.log("[ISS] Found TLE for ISS:", issTle.name);
        const satrec = satellite.twoline2satrec(issTle.line1, issTle.line2);
        const found = predictPasses(satrec, lat, lon);
        setPasses(found);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      console.error("[ISS] Error:", msg);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [lat, lon]);

  useEffect(() => {
    fetchAndPredict();
  }, [fetchAndPredict]);

  useEffect(() => {
    if (passes.length === 0) return;
    const next = passes[0];
    const tick = () => {
      const msUntil = next.rise.getTime() - Date.now();
      setCountdown(formatCountdown(msUntil));
      if (notifEnabled && !notifFiredRef.current && msUntil > 0 && msUntil <= 10 * 60 * 1000) {
        notifFiredRef.current = true;
        if (Notification.permission === "granted") {
          new Notification("🛸 ISS passes over you in 10 minutes!", {
            body: `ISS rises from ${azimuthLabel(next.riseAzimuth)} → ${azimuthLabel(next.setAzimuth)}, peak ${Math.round(next.maxElevation)}°. Open Panoraa to track it!`,
            icon: "/panoraa-logo-icon-transparent.png",
          });
        }
      }
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [passes, notifEnabled]);

  const toggleNotifications = async () => {
    if (notifEnabled) { setNotifEnabled(false); notifFiredRef.current = false; return; }
    const perm = Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
    if (perm === "granted") { notifFiredRef.current = false; setNotifEnabled(true); }
  };

  if (dismissed) return null;

  if (loading) {
    return (
      <div className="flex items-center gap-3 px-4 py-3 bg-white/5 border border-white/10 rounded-2xl text-sm text-white/40">
        <SatIcon className="w-4 h-4 animate-pulse text-purple-400" />
        <span>Calculating ISS passes over {locationLabel}…</span>
      </div>
    );
  }

  if (error || passes.length === 0) {
    // Show a subtle error state for debugging
    console.warn("[ISS] Not rendering:", error ?? "no passes found");
    return null;
  }

  const next = passes[0];
  const now = Date.now();
  const msUntil = next.rise.getTime() - now;
  const isOverhead = msUntil <= 0 && next.set.getTime() > now;
  const isImminent = msUntil > 0 && msUntil <= 10 * 60 * 1000;

  const riseTime = next.rise.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const setTime = next.set.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className={`relative rounded-2xl border overflow-hidden text-left ${
          isOverhead ? "border-green-500/40 bg-green-500/10"
          : isImminent ? "border-yellow-500/40 bg-yellow-500/10"
          : "border-purple-500/20 bg-purple-500/5"
        }`}
      >
        <div className="flex items-center gap-3 p-4">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            isOverhead ? "bg-green-500/20" : isImminent ? "bg-yellow-500/20" : "bg-purple-500/20"
          }`}>
            <SatIcon className={`w-5 h-5 ${isOverhead ? "text-green-400" : isImminent ? "text-yellow-400" : "text-purple-400"}`} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-bold text-white font-['Space_Grotesk']">
                {isOverhead ? "🛸 ISS Overhead Now!" : "ISS Next Pass"}
              </span>
              {(isImminent || isOverhead) && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wide ${
                  isOverhead ? "bg-green-500/30 text-green-300" : "bg-yellow-500/30 text-yellow-300"
                }`}>
                  {isOverhead ? "LIVE" : "SOON"}
                </span>
              )}
            </div>
            <div className="flex items-center gap-3 mt-0.5 flex-wrap text-xs text-white/40">
              <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{locationLabel}</span>
              <span>
                {isOverhead
                  ? `Sets at ${setTime} · ${Math.round(next.maxElevation)}° peak`
                  : `${riseTime}–${setTime} · ${Math.round(next.maxElevation)}° peak · ${azimuthLabel(next.riseAzimuth)}→${azimuthLabel(next.setAzimuth)}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isOverhead && (
              <div className="text-right mr-1">
                <div className={`text-xl font-bold font-mono leading-tight ${isImminent ? "text-yellow-300" : "text-white"}`}>{countdown}</div>
                <div className="text-[10px] text-white/30">until rise</div>
              </div>
            )}
            <button onClick={toggleNotifications} title={notifEnabled ? "Disable reminder" : "Remind me 10 min before"}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                notifEnabled ? "bg-purple-500/30 text-purple-300 border border-purple-500/30" : "bg-white/5 text-white/50 hover:bg-white/10 hover:text-white border border-white/10"
              }`}>
              {notifEnabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{notifEnabled ? "Reminder On" : "Set Reminder"}</span>
            </button>
            <button onClick={() => setExpanded(e => !e)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/40 hover:text-white transition-colors cursor-pointer">
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button onClick={() => setDismissed(true)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/40 hover:text-white transition-colors cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {expanded && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} className="overflow-hidden">
              <div className="px-4 pb-4 border-t border-white/5 pt-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {passes.slice(0, 4).map((p, i) => {
                    const msTo = p.rise.getTime() - Date.now();
                    const isNow = msTo <= 0 && p.set.getTime() > Date.now();
                    return (
                      <div key={i} className={`rounded-xl p-3 ${i === 0 ? "bg-purple-500/10 border border-purple-500/20" : "bg-white/[0.03] border border-white/5"}`}>
                        <div className="flex items-center gap-1 mb-1.5">
                          <Clock className="w-3 h-3 text-white/30" />
                          <span className="text-[10px] text-white/40 font-medium uppercase tracking-wide">
                            {isNow ? "Now" : i === 0 ? "Next" : `Pass ${i + 1}`}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white font-mono">
                          {p.rise.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                        <div className="text-[10px] text-white/30 mt-0.5">
                          {p.rise.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" })}
                        </div>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          <span className="text-[10px] bg-white/5 px-1.5 py-0.5 rounded text-white/50 font-mono">↑{Math.round(p.maxElevation)}°</span>
                          <span className="text-[10px] bg-white/5 px-1.5 py-0.5 rounded text-white/50">{azimuthLabel(p.riseAzimuth)}→{azimuthLabel(p.setAzimuth)}</span>
                        </div>
                        <div className="text-[10px] text-white/25 mt-1">{Math.floor(p.duration / 60)}m {p.duration % 60}s</div>
                      </div>
                    );
                  })}
                </div>
                {notifEnabled && (
                  <p className="mt-3 flex items-center gap-1.5 text-xs text-purple-300">
                    <Bell className="w-3 h-3" /> You'll be notified 10 minutes before the next pass
                  </p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </AnimatePresence>
  );
}
