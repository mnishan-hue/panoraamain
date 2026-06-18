import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Plane, Satellite, Zap, Bell, Shield, Eye, ArrowRight, ChevronDown, Mail, MessageCircle, Star, Radio } from "lucide-react";
import { Link } from "wouter";
import { useUser, useClerk } from "@clerk/react";
import IssPassAlert from "@/components/IssPassAlert";

const STARS = Array.from({ length: 80 }, (_, i) => ({
  id: i,
  top: `${(i * 37 + 13) % 100}%`,
  left: `${(i * 53 + 7) % 100}%`,
  size: (i % 3) + 1,
  opacity: 0.05 + (i % 6) * 0.08,
  dur: 3 + (i % 5),
}));

const FEATURES = [
  {
    icon: Plane,
    title: "Live Aircraft Tracking",
    desc: "Every aircraft above you — registration, route, altitude, speed — updated every 3 seconds from real ADS-B data.",
    color: "from-blue-500/20 to-blue-600/5",
    accent: "text-blue-400",
    border: "border-blue-500/20",
  },
  {
    icon: Satellite,
    title: "ISS & Satellite Passes",
    desc: "Know exactly when the ISS will cross your sky. Get precise pass times, peak elevation, and direction.",
    color: "from-purple-500/20 to-purple-600/5",
    accent: "text-purple-400",
    border: "border-purple-500/20",
  },
  {
    icon: Eye,
    title: "Projection Mode",
    desc: "Point your projector at the ceiling and watch live aircraft and satellites fly across it in real time.",
    color: "from-cyan-500/20 to-cyan-600/5",
    accent: "text-cyan-400",
    border: "border-cyan-500/20",
  },
  {
    icon: Bell,
    title: "Emergency Alerts",
    desc: "Instant alerts when any aircraft nearby squawks 7700 (emergency), 7600 (radio failure), or 7500 (hijack).",
    color: "from-red-500/20 to-red-600/5",
    accent: "text-red-400",
    border: "border-red-500/20",
  },
  {
    icon: Radio,
    title: "Aircraft Enrichment",
    desc: "Tap any blip to see the airline name, flight number, aircraft type, real photo, and full route.",
    color: "from-amber-500/20 to-amber-600/5",
    accent: "text-amber-400",
    border: "border-amber-500/20",
  },
  {
    icon: Shield,
    title: "Works Anywhere",
    desc: "Auto-detects your location or search any city worldwide. Works on desktop, phone, and projector.",
    color: "from-emerald-500/20 to-emerald-600/5",
    accent: "text-emerald-400",
    border: "border-emerald-500/20",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Create a free account",
    desc: "Sign up in 10 seconds with Google. No credit card needed. You get 1 full hour of Projection Mode free.",
    color: "text-blue-400",
    bg: "bg-blue-500/10 border-blue-500/20",
  },
  {
    n: "02",
    title: "Set your location",
    desc: "Panoraa auto-detects your position or let you search any city. All tracking is anchored to your coordinates.",
    color: "text-purple-400",
    bg: "bg-purple-500/10 border-purple-500/20",
  },
  {
    n: "03",
    title: "Look up — and know",
    desc: "Every aircraft and satellite above you appears live. Tap any blip for full details. Enable Projection Mode to cast it on your ceiling.",
    color: "text-cyan-400",
    bg: "bg-cyan-500/10 border-cyan-500/20",
  },
];

function UserNav() {
  const { user } = useUser();
  const { signOut } = useClerk();
  return (
    <div className="flex items-center gap-3">
      {user?.imageUrl && (
        <img src={user.imageUrl} alt={user.firstName ?? ""} className="w-8 h-8 rounded-full border border-white/20 hidden sm:block" />
      )}
      <Link href="/dashboard">
        <button className="text-sm text-white/70 hover:text-white border border-white/10 px-3 py-1.5 rounded-full hover:bg-white/5 transition-colors cursor-pointer">
          Open App
        </button>
      </Link>
      <button
        onClick={() => signOut()}
        className="text-xs text-white/40 hover:text-white/70 transition-colors cursor-pointer hidden sm:block"
      >
        Sign out
      </button>
    </div>
  );
}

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
      className={`relative rounded-2xl border p-7 flex flex-col ${
        highlight
          ? "border-purple-500/50 bg-gradient-to-b from-purple-500/10 to-transparent"
          : "border-white/10 bg-white/[0.03]"
      }`}
    >
      {badge && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-semibold whitespace-nowrap">
          {badge}
        </div>
      )}
      <div className="mb-5">
        <p className="text-sm font-medium text-white/50 mb-1">{name}</p>
        <div className="flex items-end gap-1">
          <span className="text-4xl font-bold font-['Space_Grotesk'] text-white">{price}</span>
          <span className="text-white/40 text-sm mb-1">{period}</span>
        </div>
      </div>
      <ul className="space-y-2.5 flex-1 mb-7">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2.5 text-sm text-white/70">
            <Star className="w-3.5 h-3.5 text-purple-400 mt-0.5 flex-shrink-0" />
            {f}
          </li>
        ))}
      </ul>
      <Link href={ctaHref}>
        <button
          className={`w-full py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            highlight
              ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-[0_0_20px_-5px_rgba(139,92,246,0.4)]"
              : "bg-white/5 hover:bg-white/10 border border-white/10 text-white"
          }`}
        >
          {ctaLabel}
        </button>
      </Link>
    </motion.div>
  );
}

export default function Home() {
  const { isSignedIn } = useUser();
  const [isScrolled, setIsScrolled] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const heroY = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);

  useEffect(() => {
    const h = () => setIsScrolled(window.scrollY > 40);
    window.addEventListener("scroll", h, { passive: true });
    return () => window.removeEventListener("scroll", h);
  }, []);

  return (
    <div className="min-h-screen bg-[#060912] text-white overflow-x-hidden selection:bg-purple-500/30">
      <IssPassAlert />

      {/* Star field */}
      <div className="fixed inset-0 pointer-events-none">
        {STARS.map((s) => (
          <div
            key={s.id}
            className="absolute rounded-full bg-white"
            style={{
              top: s.top, left: s.left,
              width: s.size, height: s.size,
              opacity: s.opacity,
              animation: `pulse ${s.dur}s ease-in-out infinite alternate`,
            }}
          />
        ))}
        <div className="absolute top-[-15%] left-[-10%] w-[50%] h-[50%] bg-blue-700/15 blur-[140px] rounded-full" />
        <div className="absolute top-[10%] right-[-15%] w-[40%] h-[60%] bg-purple-700/15 blur-[160px] rounded-full" />
        <div className="absolute bottom-[-10%] left-[15%] w-[50%] h-[30%] bg-indigo-800/10 blur-[120px] rounded-full" />
      </div>

      {/* Nav */}
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${isScrolled ? "bg-[#060912]/85 backdrop-blur-xl border-b border-white/5 py-3" : "bg-transparent py-5"}`}>
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/panoraa-logo-icon-transparent.png"
              alt="Panoraa"
              className="h-12 w-12 object-contain drop-shadow-[0_0_12px_rgba(99,179,237,0.65)]"
            />
            <span className="font-['Space_Grotesk'] text-2xl font-bold tracking-wide bg-gradient-to-r from-white via-blue-100 to-purple-200 bg-clip-text text-transparent">
              Panoraa
            </span>
          </div>
          <nav className="hidden md:flex items-center gap-7 text-sm text-white/50">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#how" className="hover:text-white transition-colors">How it works</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
          </nav>
          {isSignedIn ? (
            <UserNav />
          ) : (
            <div className="flex items-center gap-3">
              <Link href="/sign-in">
                <button className="text-sm text-white/60 hover:text-white transition-colors cursor-pointer">Sign in</button>
              </Link>
              <Link href="/sign-up">
                <button className="text-sm bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-2 rounded-full transition-all cursor-pointer">
                  Get started
                </button>
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* HERO */}
      <section ref={heroRef} className="relative min-h-screen flex flex-col items-center justify-center text-center px-6 pt-24 pb-16">
        <motion.div style={{ y: heroY, opacity: heroOpacity }} className="relative z-10 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 text-xs text-white/50 mb-8"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live aircraft data · ISS tracking · Projection mode
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="font-['Space_Grotesk'] text-5xl md:text-7xl font-bold leading-[1.08] tracking-tight mb-6"
          >
            Look up.{" "}
            <span className="bg-gradient-to-r from-blue-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
              Know exactly
            </span>
            <br />
            what you see.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="text-lg md:text-xl text-white/50 max-w-2xl mx-auto leading-relaxed mb-10"
          >
            Turn your ceiling into a live sky. Every aircraft and satellite above you —
            identified, tracked, and projected in real time. One free hour, no card required.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-3"
          >
            <Link href="/sign-up">
              <button className="flex items-center gap-2.5 px-7 py-4 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold text-base transition-all shadow-[0_0_30px_-8px_rgba(139,92,246,0.6)] hover:shadow-[0_0_40px_-6px_rgba(139,92,246,0.7)] cursor-pointer">
                Start Free — 1 Hour
                <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
            <Link href="/dashboard">
              <button className="flex items-center gap-2.5 px-7 py-4 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white font-medium text-base transition-all cursor-pointer">
                <Eye className="w-4 h-4" />
                Open Sky View
              </button>
            </Link>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
            className="text-xs text-white/25 mt-5"
          >
            No credit card · 1 hour free · Then ₹249/mo or ₹2000/yr
          </motion.p>
        </motion.div>

        {/* Mock UI preview */}
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.5, ease: "easeOut" }}
          className="relative z-10 mt-20 w-full max-w-3xl mx-auto"
        >
          <div className="relative rounded-2xl border border-white/10 bg-[#0a0f1e]/80 backdrop-blur overflow-hidden shadow-[0_40px_80px_-20px_rgba(0,0,0,0.8)]">
            {/* Browser chrome */}
            <div className="flex items-center gap-2 px-4 py-3 border-b border-white/5 bg-white/[0.02]">
              <div className="w-3 h-3 rounded-full bg-red-500/60" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <div className="w-3 h-3 rounded-full bg-emerald-500/60" />
              <div className="flex-1 mx-3 h-5 bg-white/5 rounded-full flex items-center px-3">
                <span className="text-xs text-white/20">panoraa.app/sky</span>
              </div>
            </div>
            {/* Sky canvas mock */}
            <div className="relative h-64 bg-[#060912] overflow-hidden">
              {/* Stars */}
              {Array.from({ length: 30 }, (_, i) => (
                <div key={i} className="absolute rounded-full bg-white"
                  style={{
                    top: `${(i * 41 + 7) % 100}%`, left: `${(i * 67 + 11) % 100}%`,
                    width: (i % 2) + 1, height: (i % 2) + 1,
                    opacity: 0.1 + (i % 4) * 0.1,
                  }} />
              ))}
              {/* Aircraft blips */}
              {[
                { top: "30%", left: "20%", label: "AI-302", colorClass: "bg-blue-400", trailColor: "#60a5fa", dir: 1 },
                { top: "55%", left: "60%", label: "6E-741", colorClass: "bg-emerald-400", trailColor: "#34d399", dir: -1 },
                { top: "20%", left: "75%", label: "9W-515", colorClass: "bg-amber-400", trailColor: "#fbbf24", dir: 1 },
              ].map(({ top, left, label, colorClass, trailColor, dir }) => (
                <div key={label} className="absolute" style={{ top, left }}>
                  {/* Trail */}
                  <div
                    className="absolute top-1/2 -translate-y-1/2"
                    style={{
                      right: dir > 0 ? "100%" : "auto",
                      left: dir < 0 ? "100%" : "auto",
                      width: 32,
                      height: 2,
                      background: dir > 0
                        ? `linear-gradient(to left, ${trailColor}cc, transparent)`
                        : `linear-gradient(to right, ${trailColor}cc, transparent)`,
                      borderRadius: 2,
                    }}
                  />
                  {/* Blip */}
                  <div className={`w-2.5 h-2.5 rounded-full ${colorClass} shadow-[0_0_8px_currentColor] animate-pulse relative z-10`} />
                  <div className="absolute top-3 left-3 text-[10px] font-mono text-white/60 whitespace-nowrap">{label}</div>
                </div>
              ))}
              {/* ISS orbit arc */}
              <svg className="absolute inset-0 w-full h-full opacity-20" viewBox="0 0 100 100" preserveAspectRatio="none">
                <ellipse cx="50" cy="50" rx="45" ry="25" fill="none" stroke="rgb(139,92,246)" strokeWidth="0.3" strokeDasharray="2 1" />
              </svg>
              {/* HUD overlay */}
              <div className="absolute bottom-3 left-3 text-[10px] font-mono text-white/30 space-y-0.5">
                <div>LAT 19.09° · LON 72.87°</div>
                <div>RADIUS 50km · 12 AIRCRAFT</div>
              </div>
              <div className="absolute top-3 right-3 flex items-center gap-1.5 text-[10px] text-emerald-400 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                LIVE
              </div>
            </div>
          </div>
          {/* Glow under the preview */}
          <div className="absolute inset-x-10 -bottom-6 h-10 bg-purple-600/20 blur-xl rounded-full" />
        </motion.div>

        {/* Scroll cue */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2 }}
          className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 text-white/20"
        >
          <ChevronDown className="w-5 h-5 animate-bounce" />
        </motion.div>
      </section>

      {/* STATS STRIP */}
      <section className="relative z-10 py-14 px-6 border-y border-white/5 bg-white/[0.015]">
        <div className="max-w-4xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8">
          {[
            { value: "3s", label: "Live refresh interval", color: "text-blue-400" },
            { value: "60+", label: "Aircraft per scan", color: "text-emerald-400" },
            { value: "500+", label: "Satellites tracked", color: "text-purple-400" },
            { value: "100%", label: "Real ADS-B data", color: "text-amber-400" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, duration: 0.5 }}
              className="text-center"
            >
              <div className={`font-['Space_Grotesk'] text-4xl font-black mb-1 ${stat.color}`}>
                {stat.value}
              </div>
              <div className="text-xs text-white/35 uppercase tracking-wide">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how" className="relative z-10 py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-xs font-semibold tracking-widest text-purple-400/70 uppercase mb-3">How it works</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold">Up and running in 30 seconds</h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {STEPS.map((s, i) => (
              <motion.div
                key={s.n}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`relative rounded-2xl border p-7 ${s.bg}`}
              >
                <div className={`font-['Space_Grotesk'] text-5xl font-black mb-4 opacity-30 ${s.color}`}>{s.n}</div>
                <h3 className="font-['Space_Grotesk'] text-lg font-bold mb-2">{s.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="relative z-10 py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-xs font-semibold tracking-widest text-blue-400/70 uppercase mb-3">Features</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold">Everything above you, explained</h2>
            <p className="text-white/40 mt-4 max-w-xl mx-auto text-base">
              Real data. No gimmicks. Every feature connects to live ADS-B, TLE orbital data, and Nominatim geocoding.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06 }}
                className={`rounded-2xl border ${f.border} bg-gradient-to-b ${f.color} p-6 group hover:scale-[1.02] transition-transform duration-200`}
              >
                <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center mb-4 ${f.accent}`}>
                  <f.icon className="w-5 h-5" />
                </div>
                <h3 className="font-['Space_Grotesk'] font-bold text-base mb-2">{f.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="relative z-10 py-28 px-6">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <p className="text-xs font-semibold tracking-widest text-cyan-400/70 uppercase mb-3">Pricing</p>
            <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold">Start free. Stay if you love it.</h2>
            <p className="text-white/40 mt-4 text-base">One free hour of Projection Mode — no card needed.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
            <PricingCard
              name="Free Trial"
              price="Free"
              period="1 hour"
              features={[
                "Full Projection Mode",
                "Live aircraft tracking",
                "ISS & satellite passes",
                "Emergency alerts",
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
            className="text-center text-xs text-white/25 mt-8"
          >
            Payments processed securely via Razorpay. Cancel anytime.
          </motion.p>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative z-10 py-28 px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="max-w-2xl mx-auto text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-500 to-purple-600 flex items-center justify-center mx-auto mb-8 shadow-[0_0_30px_rgba(139,92,246,0.4)]">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h2 className="font-['Space_Grotesk'] text-4xl md:text-5xl font-bold mb-5">
            The sky is busier than you think.
          </h2>
          <p className="text-white/50 text-lg mb-10 leading-relaxed">
            Right now, dozens of aircraft and satellites are passing above you. Panoraa tells you exactly what they are.
          </p>
          <Link href="/sign-up">
            <button className="inline-flex items-center gap-3 px-8 py-4 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-semibold text-lg transition-all shadow-[0_0_30px_-8px_rgba(139,92,246,0.6)] cursor-pointer">
              Start Free — 1 Hour
              <ArrowRight className="w-5 h-5" />
            </button>
          </Link>
          <p className="text-xs text-white/20 mt-4">No card · 1 hour free · Cancel anytime</p>
        </motion.div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-white/5 py-10 px-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2 opacity-60">
            <img src="/panoraa-logo-icon-transparent.png" alt="Panoraa" className="h-7 w-7 object-contain" />
            <span className="font-['Space_Grotesk'] text-base font-semibold text-white">Panoraa</span>
          </div>

          <div className="flex items-center gap-6 text-sm text-white/40">
            <Link href="/privacy"><span className="hover:text-white/70 transition-colors cursor-pointer">Privacy Policy</span></Link>
            <Link href="/terms"><span className="hover:text-white/70 transition-colors cursor-pointer">Terms of Service</span></Link>
          </div>

          <div className="flex items-center gap-5 text-sm text-white/40">
            <a href="mailto:contactusplanoraa@gmail.com" className="flex items-center gap-1.5 hover:text-white/70 transition-colors">
              <Mail className="w-3.5 h-3.5" /> Email us
            </a>
            <a href="https://wa.me/918310260793" target="_blank" rel="noreferrer" className="flex items-center gap-1.5 hover:text-white/70 transition-colors">
              <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
            </a>
          </div>
        </div>
        <div className="text-center text-xs text-white/15 mt-6">
          © {new Date().getFullYear()} Panoraa. Real ADS-B data · Live TLE orbits · Nominatim geocoding.
        </div>
      </footer>

      <style>{`
        @keyframes pulse {
          from { opacity: var(--tw-opacity, 0.1); }
          to { opacity: calc(var(--tw-opacity, 0.1) * 3); }
        }
      `}</style>
    </div>
  );
}
