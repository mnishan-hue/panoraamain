import { useState, useEffect, useRef, useMemo } from "react";
import { motion, useScroll, useTransform, AnimatePresence } from "framer-motion";
import {
  Plane, Satellite, Zap, Bell, Shield, Eye, ArrowRight, ChevronDown,
  Mail, MessageCircle, Star, Radio, Projector, Sparkles, ChevronRight,
  Tv2, MapPin, Globe, Lock, Activity, Layers,
} from "lucide-react";
import { Link } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import IssPassAlert from "@/components/IssPassAlert";

/* ─── Star field data (150 stars, stable across renders) ─── */
const STARS = Array.from({ length: 150 }, (_, i) => ({
  id: i,
  top: `${((i * 6271 + 1337) % 9973) / 9973 * 100}%`,
  left: `${((i * 3847 + 2741) % 8191) / 8191 * 100}%`,
  size: (i % 3 === 0 ? 2 : 1),
  baseOpacity: 0.08 + (i % 7) * 0.07,
  dur: 2.4 + (i % 11) * 0.4,
  delay: (i % 13) * 0.3,
}));

/* ─── Feature list ─── */
const FEATURES = [
  {
    icon: Plane,
    title: "Live Aircraft Tracking",
    desc: "Every aircraft above you — registration, route, altitude, speed — updated every 3 seconds from real ADS-B data.",
    grad: "from-blue-500/20 to-blue-600/5",
    accent: "text-blue-400",
    border: "border-blue-500/20",
    glow: "rgba(59,130,246,0.15)",
  },
  {
    icon: Satellite,
    title: "ISS & Satellite Passes",
    desc: "Know exactly when the ISS will cross your sky. Get precise pass times, peak elevation, and direction.",
    grad: "from-purple-500/20 to-purple-600/5",
    accent: "text-purple-400",
    border: "border-purple-500/20",
    glow: "rgba(139,92,246,0.15)",
  },
  {
    icon: Tv2,
    title: "Projection Mode",
    desc: "Point your projector at the ceiling and watch live aircraft and satellites fly across it in real time.",
    grad: "from-cyan-500/20 to-cyan-600/5",
    accent: "text-cyan-400",
    border: "border-cyan-500/20",
    glow: "rgba(6,182,212,0.15)",
  },
  {
    icon: Bell,
    title: "Emergency Squawk Alerts",
    desc: "Instant alerts when any aircraft nearby squawks 7700 (emergency), 7600 (radio failure), or 7500 (hijack).",
    grad: "from-red-500/20 to-red-600/5",
    accent: "text-red-400",
    border: "border-red-500/20",
    glow: "rgba(239,68,68,0.15)",
  },
  {
    icon: Radio,
    title: "Aircraft Enrichment",
    desc: "Tap any blip to see the airline name, flight number, aircraft type, real photo, and full route.",
    grad: "from-amber-500/20 to-amber-600/5",
    accent: "text-amber-400",
    border: "border-amber-500/20",
    glow: "rgba(245,158,11,0.15)",
  },
  {
    icon: Globe,
    title: "Works Anywhere",
    desc: "Auto-detects your location or search any city worldwide. Works on desktop, phone, and projector.",
    grad: "from-emerald-500/20 to-emerald-600/5",
    accent: "text-emerald-400",
    border: "border-emerald-500/20",
    glow: "rgba(16,185,129,0.15)",
  },
  {
    icon: Activity,
    title: "Real-Time Data Feed",
    desc: "Powered by live ADS-B receivers. No simulated data, no delays — exactly what's in the sky right now.",
    grad: "from-rose-500/20 to-rose-600/5",
    accent: "text-rose-400",
    border: "border-rose-500/20",
    glow: "rgba(244,63,94,0.15)",
  },
  {
    icon: Layers,
    title: "Orbital Calculations",
    desc: "Satellites tracked using live TLE data with SGP4 propagation — the same math NASA uses.",
    grad: "from-violet-500/20 to-violet-600/5",
    accent: "text-violet-400",
    border: "border-violet-500/20",
    glow: "rgba(139,92,246,0.15)",
  },
  {
    icon: Lock,
    title: "Private & Secure",
    desc: "Your location data never leaves your device. No tracking, no selling your data — ever.",
    grad: "from-teal-500/20 to-teal-600/5",
    accent: "text-teal-400",
    border: "border-teal-500/20",
    glow: "rgba(20,184,166,0.15)",
  },
];

/* ─── How it works steps ─── */
const STEPS = [
  {
    n: "01",
    title: "Create a free account",
    desc: "Sign up in 10 seconds with Google. No credit card needed. You get 1 full hour of Projection Mode free.",
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
    glow: "shadow-[0_0_40px_-15px_rgba(59,130,246,0.4)]",
  },
  {
    n: "02",
    title: "Set your location",
    desc: "Panoraa auto-detects your position or lets you search any city. All tracking is anchored to your coordinates.",
    color: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20",
    glow: "shadow-[0_0_40px_-15px_rgba(139,92,246,0.4)]",
  },
  {
    n: "03",
    title: "Look up — and know",
    desc: "Every aircraft and satellite above you appears live. Tap any blip for full details. Enable Projection Mode to cast it on your ceiling.",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
    glow: "shadow-[0_0_40px_-15px_rgba(6,182,212,0.4)]",
  },
];

/* ─── Mini onboarding quiz ─── */
const QUIZ = [
  {
    id: "interest",
    q: "What are you curious about?",
    opts: [
      { value: "aircraft", label: "Aircraft", icon: <Plane className="w-5 h-5" />, desc: "Flights overhead" },
      { value: "satellites", label: "Satellites", icon: <Satellite className="w-5 h-5" />, desc: "ISS & orbits" },
      { value: "projection", label: "Project it", icon: <Tv2 className="w-5 h-5" />, desc: "Ceiling mode" },
      { value: "all", label: "All of it", icon: <Sparkles className="w-5 h-5" />, desc: "The full experience" },
    ],
  },
  {
    id: "setup",
    q: "Where will you track from?",
    opts: [
      { value: "home", label: "Home / Rooftop", icon: <MapPin className="w-5 h-5" />, desc: "Fixed location" },
      { value: "projector", label: "Projector setup", icon: <Projector className="w-5 h-5" />, desc: "Ceiling mode" },
      { value: "mobile", label: "On the go", icon: <Globe className="w-5 h-5" />, desc: "Anywhere" },
      { value: "curious", label: "Just exploring", icon: <Eye className="w-5 h-5" />, desc: "See what's up" },
    ],
  },
];

function MiniQuiz({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const q = QUIZ[step];
  const isLast = step === QUIZ.length - 1;

  const handleNext = () => {
    if (!selected) return;
    if (isLast) {
      setDone(true);
      setTimeout(onComplete, 400);
    } else {
      setStep(s => s + 1);
      setSelected(null);
    }
  };

  if (done) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={step}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-xl mx-auto"
      >
        {/* Progress dots */}
        <div className="flex items-center justify-center gap-2 mb-5">
          {QUIZ.map((_, i) => (
            <div
              key={i}
              className={`rounded-full transition-all duration-300 ${
                i === step
                  ? "w-6 h-1.5 bg-gradient-to-r from-blue-500 to-purple-500"
                  : i < step
                  ? "w-1.5 h-1.5 bg-white/40"
                  : "w-1.5 h-1.5 bg-white/15"
              }`}
            />
          ))}
        </div>

        <p className="text-center text-sm text-white/40 mb-3 font-medium tracking-wide">
          {q.q}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {q.opts.map(opt => (
            <button
              key={opt.value}
              onClick={() => setSelected(opt.value)}
              className={`group flex flex-col items-center gap-2 py-4 px-3 rounded-2xl border text-center transition-all duration-200 cursor-pointer ${
                selected === opt.value
                  ? "border-blue-500/60 bg-blue-500/10 shadow-[0_0_20px_-8px_rgba(59,130,246,0.5)]"
                  : "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/20"
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                selected === opt.value
                  ? "bg-blue-500/20 text-blue-300"
                  : "bg-white/5 text-white/40 group-hover:text-white/60"
              }`}>
                {opt.icon}
              </div>
              <div>
                <div className={`text-xs font-semibold font-['Space_Grotesk'] transition-colors ${
                  selected === opt.value ? "text-white" : "text-white/60 group-hover:text-white/80"
                }`}>
                  {opt.label}
                </div>
                <div className="text-[10px] text-white/25 mt-0.5">{opt.desc}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between mt-4">
          <button
            onClick={() => { setDone(true); setTimeout(onComplete, 300); }}
            className="text-xs text-white/20 hover:text-white/50 transition-colors cursor-pointer"
          >
            Skip →
          </button>
          <button
            onClick={handleNext}
            disabled={!selected}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              selected
                ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-[0_0_20px_-6px_rgba(99,102,241,0.5)]"
                : "bg-white/5 text-white/20 cursor-not-allowed"
            }`}
          >
            {isLast ? "Show me →" : "Next"}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}

/* ─── Pricing card ─── */
function PricingCard({
  name, price, period, badge, features, highlight, ctaLabel, ctaHref,
}: {
  name: string; price: string; period: string; badge?: string;
  features: string[]; highlight?: boolean; ctaLabel: string; ctaHref: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      className={`relative rounded-2xl border p-7 flex flex-col transition-all duration-300 ${
        highlight
          ? "border-blue-500/40 bg-gradient-to-b from-blue-500/10 via-purple-500/5 to-transparent shadow-[0_0_50px_-20px_rgba(99,102,241,0.3)]"
          : "border-white/10 bg-white/[0.03] hover:border-white/20"
      }`}
    >
      {badge && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-semibold whitespace-nowrap shadow-lg">
          {badge}
        </div>
      )}
      <div className="mb-5">
        <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{name}</p>
        <div className="flex items-end gap-1">
          <span className="text-4xl font-black font-['Space_Grotesk'] text-white">{price}</span>
          <span className="text-white/35 text-sm mb-1.5">{period}</span>
        </div>
      </div>
      <ul className="space-y-2.5 flex-1 mb-7">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm text-white/65">
            <span className="w-4 h-4 rounded-full bg-gradient-to-br from-blue-500/30 to-purple-500/30 flex items-center justify-center shrink-0 mt-0.5">
              <Star className="w-2 h-2 text-purple-300" />
            </span>
            {f}
          </li>
        ))}
      </ul>
      <Link href={ctaHref}>
        <button
          className={`w-full py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            highlight
              ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white shadow-[0_0_24px_-6px_rgba(99,102,241,0.45)] hover:shadow-[0_0_32px_-4px_rgba(99,102,241,0.55)]"
              : "bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 text-white"
          }`}
        >
          {ctaLabel}
        </button>
      </Link>
    </motion.div>
  );
}

/* ─── User nav (when signed in) ─── */
function UserNav() {
  const { user } = useUser();
  const { signOut } = useClerk();
  return (
    <div className="flex items-center gap-3">
      {user?.imageUrl && (
        <img src={user.imageUrl} alt={user.firstName ?? ""} className="w-8 h-8 rounded-full border border-white/20 hidden sm:block" />
      )}
      <Link href="/dashboard">
        <button className="text-sm text-white/70 hover:text-white border border-white/15 px-4 py-2 rounded-full hover:bg-white/5 transition-all cursor-pointer">
          Open App
        </button>
      </Link>
      <button
        onClick={() => signOut()}
        className="text-xs text-white/30 hover:text-white/60 transition-colors cursor-pointer hidden sm:block"
      >
        Sign out
      </button>
    </div>
  );
}

/* ══════════════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════════════ */
export default function Home() {
  const { isSignedIn } = useUser();
  const [isScrolled, setIsScrolled] = useState(false);
  const [quizDone, setQuizDone] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "20%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.65], [1, 0]);

  useEffect(() => {
    const h = () => setIsScrolled(window.scrollY > 40);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  /* Unique star keyframe per star — inject once */
  const starStyles = useMemo(() => {
    return STARS.map(s =>
      `@keyframes starPulse${s.id}{0%{opacity:${s.baseOpacity}}100%{opacity:${Math.min(s.baseOpacity * 3.5, 0.9)}}}`
    ).join("\n");
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white overflow-x-hidden selection:bg-blue-500/30">
      <IssPassAlert />

      {/* ── Inject star keyframes ── */}
      <style>{starStyles + `
        @keyframes gridScroll { 0%{background-position:0 0} 100%{background-position:0 60px} }
        @keyframes radarSpin { 0%{transform:rotate(0deg)} 100%{transform:rotate(360deg)} }
        @keyframes blipMove1 { 0%{left:18%} 50%{left:26%} 100%{left:18%} }
        @keyframes blipMove2 { 0%{left:58%} 50%{left:50%} 100%{left:58%} }
        @keyframes blipMove3 { 0%{top:18%} 50%{top:26%} 100%{top:18%} }
        @keyframes issOrbit { 0%{transform:rotate(0deg) translateX(130px) rotate(0deg)} 100%{transform:rotate(360deg) translateX(130px) rotate(-360deg)} }
      `}</style>

      {/* ── Star field (150 divs, unique CSS pulse each) ── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {STARS.map((s) => (
          <div
            key={s.id}
            className="absolute rounded-full bg-white"
            style={{
              top: s.top,
              left: s.left,
              width: s.size,
              height: s.size,
              animation: `starPulse${s.id} ${s.dur}s ${s.delay}s ease-in-out infinite alternate`,
            }}
          />
        ))}
        {/* Ambient nebula blobs */}
        <div className="absolute top-[-20%] left-[-15%] w-[55%] h-[55%] bg-blue-700/10 blur-[160px] rounded-full" />
        <div className="absolute top-[5%] right-[-20%] w-[45%] h-[65%] bg-indigo-700/10 blur-[180px] rounded-full" />
        <div className="absolute bottom-[-15%] left-[10%] w-[55%] h-[40%] bg-purple-800/8 blur-[140px] rounded-full" />
      </div>

      {/* ── Nav ── */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        isScrolled
          ? "bg-[#0a0a0f]/90 backdrop-blur-xl border-b border-white/[0.06] py-3"
          : "bg-transparent py-5"
      }`}>
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/panoraa-logo-icon-transparent.png"
              alt="Panoraa"
              className="h-9 w-9 object-contain"
              style={{ filter: "drop-shadow(0 0 10px rgba(99,179,237,0.45))" }}
            />
            <span className="font-['Space_Grotesk'] text-xl font-bold tracking-wide bg-gradient-to-r from-white via-blue-100 to-blue-300 bg-clip-text text-transparent">
              Panoraa
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm text-white/45">
            <a href="#features" className="hover:text-white transition-colors duration-200">Features</a>
            <a href="#how" className="hover:text-white transition-colors duration-200">How it works</a>
            <a href="#pricing" className="hover:text-white transition-colors duration-200">Pricing</a>
          </nav>

          {isSignedIn ? (
            <UserNav />
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/sign-in">
                <button className="text-sm text-white/50 hover:text-white transition-colors cursor-pointer">
                  Sign in
                </button>
              </Link>
              <Link href="/sign-up">
                <button className="text-sm bg-white/8 hover:bg-white/14 border border-white/12 px-4 py-2 rounded-full transition-all cursor-pointer">
                  Get started
                </button>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* ══════════════ HERO ══════════════ */}
      <section
        ref={heroRef}
        className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-28 pb-20"
      >
        <motion.div
          style={{ y: heroY, opacity: heroOpacity }}
          className="relative z-10 w-full max-w-3xl mx-auto flex flex-col items-center"
        >
          {/* Live badge */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/5 text-xs text-emerald-400/80 mb-10"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live aircraft data · ISS tracking · Projection mode
          </motion.div>

          {/* ── Logo ── */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="mb-6"
          >
            <img
              src="/panoraa-logo-icon-transparent.png"
              alt="Panoraa"
              className="mx-auto object-contain"
              style={{
                height: "110px",
                width: "110px",
                filter: "drop-shadow(0 0 20px rgba(99,179,237,0.4)) drop-shadow(0 0 50px rgba(99,102,241,0.2))",
              }}
            />
          </motion.div>

          {/* Brand name */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="font-['Space_Grotesk'] text-2xl font-bold tracking-[0.18em] uppercase bg-gradient-to-r from-white via-blue-100 to-blue-200 bg-clip-text text-transparent mb-3"
          >
            Panoraa
          </motion.p>

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            style={{
              fontSize: "22px",
              fontWeight: 300,
              color: "#94a3b8",
              letterSpacing: "0.05em",
            }}
            className="mb-10 leading-relaxed"
          >
            Every aircraft. Every satellite. Your sky, live.
          </motion.p>

          {/* ── Mini quiz ── */}
          <AnimatePresence>
            {!quizDone && !isSignedIn && (
              <motion.div
                key="quiz"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12, scale: 0.97 }}
                transition={{ duration: 0.4, delay: 0.35 }}
                className="w-full mb-8"
              >
                <MiniQuiz onComplete={() => setQuizDone(true)} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── CTA ── */}
          <AnimatePresence>
            {(quizDone || isSignedIn) && (
              <motion.div
                key="cta"
                initial={{ opacity: 0, scale: 0.92, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.5, ease: "easeOut" }}
                className="flex flex-col items-center gap-4"
              >
                <Link href={isSignedIn ? "/dashboard" : "/sign-up"}>
                  <button
                    className="flex items-center gap-3 px-10 rounded-full text-white font-semibold text-base transition-all cursor-pointer"
                    style={{
                      height: "56px",
                      background: "linear-gradient(135deg, #3b82f6, #6366f1)",
                      boxShadow: "0 0 30px -8px rgba(99,102,241,0.6)",
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.04)";
                      (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 45px -6px rgba(99,102,241,0.75)";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
                      (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 30px -8px rgba(99,102,241,0.6)";
                    }}
                  >
                    {isSignedIn ? "Open Dashboard" : "Track Your Sky"}
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </Link>
                {!isSignedIn && (
                  <p className="text-xs text-white/25">No credit card · 1 hour free · Then ₹249/mo</p>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Skip CTA (quiz not done yet) */}
          <AnimatePresence>
            {!quizDone && !isSignedIn && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ delay: 0.8 }}
                className="mt-3 text-xs text-white/20"
              >
                No credit card · 1 hour free · Then ₹249/mo
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ── Live sky preview mockup ── */}
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1, delay: 0.6, ease: "easeOut" }}
          className="relative z-10 mt-24 w-full max-w-3xl mx-auto"
        >
          <div className="relative rounded-2xl border border-white/[0.09] bg-[#080810]/90 backdrop-blur overflow-hidden shadow-[0_50px_100px_-30px_rgba(0,0,0,0.9)]">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.06] bg-white/[0.015]">
              <div className="w-3 h-3 rounded-full bg-red-500/50" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/50" />
              <div className="flex-1 mx-3 h-5 bg-white/[0.04] rounded-full flex items-center px-3">
                <span className="text-[11px] text-white/20 font-mono">panoraa.app/sky</span>
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            </div>

            {/* Sky canvas */}
            <div className="relative h-72 bg-[#080810] overflow-hidden">
              {/* Grid lines */}
              <div
                className="absolute inset-0 opacity-[0.04]"
                style={{
                  backgroundImage: "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                  animation: "gridScroll 8s linear infinite",
                }}
              />

              {/* Mini stars */}
              {Array.from({ length: 40 }, (_, i) => (
                <div
                  key={i}
                  className="absolute rounded-full bg-white"
                  style={{
                    top: `${((i * 4271 + 811) % 9001) / 9001 * 100}%`,
                    left: `${((i * 3137 + 2011) % 7919) / 7919 * 100}%`,
                    width: i % 4 === 0 ? 2 : 1,
                    height: i % 4 === 0 ? 2 : 1,
                    opacity: 0.08 + (i % 5) * 0.08,
                  }}
                />
              ))}

              {/* ISS orbit */}
              <svg className="absolute inset-0 w-full h-full opacity-[0.18]" viewBox="0 0 100 100" preserveAspectRatio="none">
                <ellipse cx="50" cy="50" rx="44" ry="22" fill="none" stroke="rgb(139,92,246)" strokeWidth="0.25" strokeDasharray="1.5 1" />
              </svg>

              {/* ISS dot */}
              <div className="absolute" style={{
                top: "50%", left: "50%",
                width: 0, height: 0,
              }}>
                <div
                  className="absolute w-2 h-2 rounded-full bg-purple-400 shadow-[0_0_8px_rgba(167,139,250,0.8)]"
                  style={{ animation: "issOrbit 20s linear infinite", marginTop: -4, marginLeft: -4 }}
                />
              </div>

              {/* Aircraft blips */}
              {[
                { top: "30%", label: "AI-302", color: "#60a5fa", trailColor: "#60a5fa", style: { animation: "blipMove1 12s ease-in-out infinite" } },
                { top: "55%", label: "6E-741", color: "#34d399", trailColor: "#34d399", style: { animation: "blipMove2 9s ease-in-out infinite" } },
                { top: "18%", label: "9W-515", color: "#fbbf24", trailColor: "#fbbf24", style: { animation: "blipMove3 15s ease-in-out infinite", left: "72%" } },
              ].map(({ top, label, color, trailColor, style }) => (
                <div key={label} className="absolute" style={{ top, left: "20%", ...style }}>
                  <div
                    className="absolute top-1/2 -translate-y-1/2"
                    style={{
                      right: "100%",
                      width: 28,
                      height: 1.5,
                      background: `linear-gradient(to left, ${trailColor}99, transparent)`,
                      borderRadius: 2,
                    }}
                  />
                  <div
                    className="w-2.5 h-2.5 rounded-full relative z-10"
                    style={{
                      backgroundColor: color,
                      boxShadow: `0 0 10px ${color}99`,
                      animation: "pulse 2s ease-in-out infinite",
                    }}
                  />
                  <div className="absolute top-3 left-3 text-[9px] font-mono whitespace-nowrap" style={{ color: `${color}99` }}>
                    {label}
                  </div>
                </div>
              ))}

              {/* HUD info */}
              <div className="absolute bottom-3 left-4 text-[9px] font-mono text-white/25 space-y-0.5">
                <div>LAT 19.09° · LON 72.87°</div>
                <div>RADIUS 50km · 12 AIRCRAFT · 3 SATELLITES</div>
              </div>

              {/* Altitude scale */}
              <div className="absolute bottom-3 right-4 flex flex-col items-end gap-0.5 text-[9px] font-mono text-white/20">
                <div className="flex items-center gap-1.5"><span className="w-2 h-0.5 bg-blue-400/60 rounded" />FL 350</div>
                <div className="flex items-center gap-1.5"><span className="w-2 h-0.5 bg-amber-400/60 rounded" />FL 280</div>
                <div className="flex items-center gap-1.5"><span className="w-2 h-0.5 bg-purple-400/60 rounded" />ISS orbit</div>
              </div>
            </div>
          </div>
          <div className="absolute inset-x-16 -bottom-6 h-12 bg-indigo-600/15 blur-2xl rounded-full" />
        </motion.div>

        {/* Scroll cue */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.4 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/15"
        >
          <ChevronDown className="w-5 h-5 animate-bounce" />
        </motion.div>
      </section>

      {/* ══════════════ STATS ══════════════ */}
      <section className="relative z-10 py-16 px-6 border-y border-white/[0.05] bg-white/[0.012]">
        <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: "3s", label: "Live refresh interval", color: "text-blue-400", glow: "rgba(59,130,246,0.3)" },
            { value: "60+", label: "Aircraft per scan", color: "text-emerald-400", glow: "rgba(16,185,129,0.3)" },
            { value: "500+", label: "Satellites tracked", color: "text-purple-400", glow: "rgba(139,92,246,0.3)" },
            { value: "100%", label: "Real ADS-B data", color: "text-amber-400", glow: "rgba(245,158,11,0.3)" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.09, duration: 0.5 }}
              className="text-center group"
            >
              <div
                className={`font-['Space_Grotesk'] text-5xl font-black mb-1.5 ${stat.color} transition-all duration-300`}
                style={{ textShadow: `0 0 30px ${stat.glow}` }}
              >
                {stat.value}
              </div>
              <div className="text-xs text-white/30 uppercase tracking-wider">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ══════════════ HOW IT WORKS ══════════════ */}
      <section id="how" className="relative z-10 py-32 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-purple-400/70 uppercase mb-4">How it works</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold mb-4">Up and running in 30 seconds</h2>
            <p className="text-white/35 text-base max-w-lg mx-auto">Three taps from zero to live sky tracking.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.12 }}
                whileHover={{ y: -4 }}
                className={`relative rounded-2xl border p-8 ${s.bg} ${s.glow} transition-all duration-300`}
              >
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-10 -right-3 w-6 h-px bg-gradient-to-r from-white/15 to-transparent z-10" />
                )}
                <div className={`font-['Space_Grotesk'] text-6xl font-black mb-5 opacity-25 ${s.color}`}>{s.n}</div>
                <h3 className="font-['Space_Grotesk'] text-lg font-bold mb-3">{s.title}</h3>
                <p className="text-sm text-white/45 leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ FEATURES ══════════════ */}
      <section id="features" className="relative z-10 py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-blue-400/70 uppercase mb-4">Features</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold mb-4">Everything above you, explained</h2>
            <p className="text-white/35 mt-2 max-w-xl mx-auto text-base leading-relaxed">
              Real data. No gimmicks. Every feature connects to live ADS-B, TLE orbital data, and Nominatim geocoding.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                whileHover={{ y: -4, scale: 1.01 }}
                className={`rounded-2xl border ${f.border} bg-gradient-to-b ${f.grad} p-6 transition-all duration-300`}
                style={{
                  boxShadow: "none",
                }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.boxShadow = `0 0 40px -15px ${f.glow}`;
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.boxShadow = "none";
                }}
              >
                <div className={`w-11 h-11 rounded-xl bg-white/[0.05] flex items-center justify-center mb-5 ${f.accent}`}>
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-['Space_Grotesk'] font-bold text-[15px] mb-2">{f.title}</h3>
                <p className="text-sm text-white/45 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════ DEMO STRIP ══════════════ */}
      <section className="relative z-10 py-20 px-6 overflow-hidden">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl border border-white/[0.08] bg-gradient-to-br from-blue-500/8 via-indigo-500/5 to-purple-500/8 p-10 md:p-14 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-80 h-80 bg-blue-600/10 blur-[100px] rounded-full pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-60 h-60 bg-purple-600/8 blur-[80px] rounded-full pointer-events-none" />

            <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
              <div className="flex-1 text-left">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-500/25 bg-blue-500/8 text-xs text-blue-400 mb-5">
                  <Tv2 className="w-3.5 h-3.5" />
                  Projection Mode
                </div>
                <h3 className="font-['Space_Grotesk'] text-2xl md:text-3xl font-bold mb-4 leading-snug">
                  Turn your ceiling into a live sky map
                </h3>
                <p className="text-white/45 text-sm leading-relaxed mb-6">
                  Connect a projector to your device and launch Projection Mode. Aircraft and satellites render in real-time on your ceiling — optimised for large displays and dark rooms.
                </p>
                <Link href={isSignedIn ? "/projection" : "/sign-up"}>
                  <button className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/8 hover:bg-white/14 border border-white/12 text-sm font-medium transition-all cursor-pointer">
                    Try Projection Mode
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </Link>
              </div>

              {/* Projection preview */}
              <div className="relative w-full md:w-72 h-48 rounded-xl border border-white/8 bg-[#070712] overflow-hidden shrink-0">
                <div
                  className="absolute inset-0 opacity-[0.06]"
                  style={{
                    backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)",
                    backgroundSize: "20px 20px",
                  }}
                />
                {/* Projector beam */}
                <div
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-full opacity-10"
                  style={{ background: "radial-gradient(ellipse at top, rgba(99,102,241,0.6), transparent 70%)" }}
                />
                {[
                  { x: "25%", y: "35%", label: "AI-302", color: "#60a5fa" },
                  { x: "60%", y: "55%", label: "6E-741", color: "#34d399" },
                  { x: "75%", y: "25%", label: "ISS", color: "#a78bfa" },
                ].map(b => (
                  <div key={b.label} className="absolute" style={{ left: b.x, top: b.y }}>
                    <div
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: b.color, boxShadow: `0 0 8px ${b.color}88`, animation: "pulse 2s ease-in-out infinite" }}
                    />
                    <div className="absolute top-2.5 left-2.5 text-[8px] font-mono whitespace-nowrap" style={{ color: `${b.color}88` }}>{b.label}</div>
                  </div>
                ))}
                <div className="absolute bottom-2.5 left-3 text-[8px] font-mono text-white/20">PROJECTION ACTIVE</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ══════════════ PRICING ══════════════ */}
      <section id="pricing" className="relative z-10 py-32 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-cyan-400/70 uppercase mb-4">Pricing</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold mb-4">Start free. Stay if you love it.</h2>
            <p className="text-white/35 text-base">One free hour of Projection Mode — no card needed.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
            <PricingCard
              name="Free Trial"
              price="Free"
              period="1 hour"
              features={[
                "Full Projection Mode",
                "Live aircraft tracking",
                "ISS & satellite passes",
                "Emergency squawk alerts",
                "No credit card required",
              ]}
              ctaLabel="Start Free Trial"
              ctaHref="/sign-up"
            />
            <PricingCard
              name="Monthly"
              price="₹249"
              period="/month"
              features={[
                "Unlimited Projection Mode",
                "Live aircraft tracking",
                "ISS & satellite passes",
                "Emergency squawk alerts",
                "Aircraft photos & enrichment",
                "Session history",
              ]}
              highlight
              badge="Most popular"
              ctaLabel="Subscribe Monthly"
              ctaHref="/pricing"
            />
            <PricingCard
              name="Yearly"
              price="₹2000"
              period="/year"
              badge="Save ₹988"
              features={[
                "Everything in Monthly",
                "Priority support",
                "Early access to new features",
                "₹167/mo effective rate",
              ]}
              ctaLabel="Subscribe Yearly"
              ctaHref="/pricing"
            />
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center text-xs text-white/20 mt-8"
          >
            Payments processed securely via Razorpay. Cancel anytime.
          </motion.p>
        </div>
      </section>

      {/* ══════════════ FINAL CTA ══════════════ */}
      <section className="relative z-10 py-32 px-6">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[500px] h-[500px] bg-indigo-600/8 blur-[120px] rounded-full" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center relative z-10"
        >
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-8"
            style={{
              background: "linear-gradient(135deg, #3b82f6, #6366f1)",
              boxShadow: "0 0 35px rgba(99,102,241,0.4)",
            }}
          >
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold mb-5">
            The sky is busier than you think.
          </h2>
          <p className="text-white/45 text-lg mb-10 leading-relaxed">
            Right now, dozens of aircraft and satellites are passing above you. Panoraa tells you exactly what they are.
          </p>
          <Link href={isSignedIn ? "/dashboard" : "/sign-up"}>
            <button
              className="inline-flex items-center gap-3 px-10 rounded-full text-white font-semibold text-base transition-all cursor-pointer"
              style={{
                height: "56px",
                background: "linear-gradient(135deg, #3b82f6, #6366f1)",
                boxShadow: "0 0 35px -8px rgba(99,102,241,0.6)",
              }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLButtonElement).style.transform = "scale(1.04)";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 50px -5px rgba(99,102,241,0.75)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLButtonElement).style.transform = "scale(1)";
                (e.currentTarget as HTMLButtonElement).style.boxShadow = "0 0 35px -8px rgba(99,102,241,0.6)";
              }}
            >
              Track Your Sky →
            </button>
          </Link>
          <p className="text-xs text-white/18 mt-4">No card · 1 hour free · Cancel anytime</p>
        </motion.div>
      </section>

      {/* ══════════════ FOOTER ══════════════ */}
      <footer className="relative z-10 border-t border-white/[0.05] py-12 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 opacity-55">
            <img src="/panoraa-logo-icon-transparent.png" alt="Panoraa" className="h-7 w-7 object-contain" />
            <span className="font-['Space_Grotesk'] text-base font-semibold text-white">Panoraa</span>
          </div>

          <div className="flex items-center gap-6 text-sm text-white/35">
            <Link href="/privacy"><span className="hover:text-white/65 transition-colors cursor-pointer">Privacy</span></Link>
            <Link href="/terms"><span className="hover:text-white/65 transition-colors cursor-pointer">Terms</span></Link>
            <a href="#features" className="hover:text-white/65 transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white/65 transition-colors">Pricing</a>
          </div>

          <div className="flex items-center gap-5 text-sm text-white/35">
            <a href="mailto:contactusplanoraa@gmail.com" className="flex items-center gap-1.5 hover:text-white/65 transition-colors">
              <Mail className="w-3.5 h-3.5" /> Email
            </a>
            <a href="https://wa.me/918310260793" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-white/65 transition-colors">
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </a>
          </div>
        </div>
        <div className="text-center text-xs text-white/12 mt-8">
          © {new Date().getFullYear()} Panoraa · Real ADS-B data · Live TLE orbits · Nominatim geocoding
        </div>
      </footer>
    </div>
  );
}
