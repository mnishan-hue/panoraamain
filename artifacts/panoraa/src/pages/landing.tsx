import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";
import { ArrowRight, Plane, Satellite, Tv2, Eye, Sparkles } from "lucide-react";

const STARS = Array.from({ length: 120 }, (_, i) => ({
  id: i,
  top: `${(i * 37 + 13) % 100}%`,
  left: `${(i * 53 + 7) % 100}%`,
  size: (i % 3) + 1,
  opacity: 0.04 + (i % 7) * 0.07,
  dur: 3 + (i % 6),
  delay: (i % 4) * 0.5,
}));

const QUESTIONS = [
  {
    id: "interest",
    heading: "What's above you right now?",
    sub: "Pick what you'd most like to know",
    options: [
      { value: "aircraft", icon: Plane, label: "Aircraft", color: "blue", desc: "Flights, routes & ADS-B data" },
      { value: "satellites", icon: Satellite, label: "Satellites & ISS", color: "purple", desc: "Orbital passes & timings" },
      { value: "both", icon: Sparkles, label: "Both, all of it", color: "cyan", desc: "Complete sky picture" },
      { value: "curious", icon: Eye, label: "No idea — show me", color: "amber", desc: "I'm just curious" },
    ],
  },
  {
    id: "mode",
    heading: "How do you want to experience it?",
    sub: "We'll set up your view",
    options: [
      { value: "screen", icon: Eye, label: "On my screen", color: "blue", desc: "Dashboard + sky map" },
      { value: "project", icon: Tv2, label: "Project on my ceiling", color: "purple", desc: "Panoraa Projection Mode" },
      { value: "mobile", icon: Plane, label: "On my phone", color: "cyan", desc: "Tap & track anywhere" },
      { value: "all", icon: Sparkles, label: "All of the above", color: "amber", desc: "I want everything" },
    ],
  },
];

const colorMap: Record<string, { ring: string; bg: string; text: string; glow: string }> = {
  blue:   { ring: "ring-blue-500/60",   bg: "bg-blue-500/10",   text: "text-blue-300",   glow: "shadow-[0_0_24px_-4px_rgba(59,130,246,0.5)]" },
  purple: { ring: "ring-purple-500/60", bg: "bg-purple-500/10", text: "text-purple-300", glow: "shadow-[0_0_24px_-4px_rgba(168,85,247,0.5)]" },
  cyan:   { ring: "ring-cyan-500/60",   bg: "bg-cyan-500/10",   text: "text-cyan-300",   glow: "shadow-[0_0_24px_-4px_rgba(34,211,238,0.5)]" },
  amber:  { ring: "ring-amber-500/60",  bg: "bg-amber-500/10",  text: "text-amber-300",  glow: "shadow-[0_0_24px_-4px_rgba(251,191,36,0.5)]" },
};

export default function Landing() {
  const [step, setStep] = useState<"intro" | "q0" | "q1" | "done">("intro");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [, setLocation] = useLocation();

  const qIndex = step === "q0" ? 0 : step === "q1" ? 1 : 0;
  const question = QUESTIONS[qIndex];

  function handleNext() {
    if (step === "intro") { setStep("q0"); return; }
    if (!selected) return;
    if (step === "q0") {
      setAnswers(a => ({ ...a, [question.id]: selected }));
      setSelected(null);
      setStep("q1");
    } else if (step === "q1") {
      setAnswers(a => ({ ...a, [question.id]: selected }));
      setStep("done");
    }
  }

  function handleEnter() {
    setLocation("/home");
  }

  return (
    <div className="min-h-screen bg-[#050810] text-white overflow-hidden select-none">
      {/* Star field */}
      <div className="fixed inset-0 pointer-events-none">
        {STARS.map(s => (
          <div
            key={s.id}
            className="absolute rounded-full bg-white"
            style={{
              top: s.top, left: s.left,
              width: s.size, height: s.size,
              opacity: s.opacity,
              animation: `pulse ${s.dur}s ${s.delay}s ease-in-out infinite alternate`,
            }}
          />
        ))}
        <div className="absolute top-[-20%] left-[-15%] w-[60%] h-[60%] bg-blue-700/12 blur-[160px] rounded-full" />
        <div className="absolute top-[20%] right-[-20%] w-[50%] h-[70%] bg-purple-700/12 blur-[180px] rounded-full" />
        <div className="absolute bottom-[-15%] left-[20%] w-[60%] h-[40%] bg-indigo-800/8 blur-[140px] rounded-full" />
      </div>

      {/* Nav */}
      <header className="fixed top-0 left-0 right-0 z-50 px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/panoraa-logo-icon-transparent.png"
            alt="Panoraa"
            className="h-11 w-11 object-contain drop-shadow-[0_0_10px_rgba(99,179,237,0.6)]"
          />
          <span className="font-['Space_Grotesk'] text-2xl font-bold tracking-wide bg-gradient-to-r from-white via-blue-100 to-purple-200 bg-clip-text text-transparent">
            Panoraa
          </span>
        </div>
        <Link href="/home">
          <button className="text-xs text-white/30 hover:text-white/60 transition-colors cursor-pointer">
            Skip intro →
          </button>
        </Link>
      </header>

      {/* Main content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center px-6">
        <AnimatePresence mode="wait">

          {/* INTRO */}
          {step === "intro" && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94, y: -20 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className="text-center max-w-3xl mx-auto"
            >
              {/* Big logo */}
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1, duration: 0.8 }}
                className="flex flex-col items-center mb-10"
              >
                <div className="relative mb-6">
                  <div className="absolute inset-0 blur-3xl bg-blue-500/20 rounded-full scale-150" />
                  <img
                    src="/panoraa-logo-icon-transparent.png"
                    alt="Panoraa"
                    className="relative h-28 w-28 object-contain drop-shadow-[0_0_32px_rgba(99,179,237,0.7)]"
                  />
                </div>
                <h1 className="font-['Space_Grotesk'] text-6xl md:text-8xl font-black tracking-tight bg-gradient-to-br from-white via-blue-100 to-purple-300 bg-clip-text text-transparent">
                  Panoraa
                </h1>
                <p className="mt-3 text-white/40 text-base md:text-lg font-light tracking-wide">
                  The live sky above you — identified.
                </p>
              </motion.div>

              {/* Animated blips */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: 0.8 }}
                className="relative w-full max-w-sm mx-auto h-32 mb-12"
              >
                {[
                  { top: "20%", left: "15%", color: "bg-blue-400", label: "AI-302", delay: 0 },
                  { top: "60%", left: "55%", color: "bg-purple-400", label: "ISS", delay: 0.3 },
                  { top: "35%", left: "78%", color: "bg-emerald-400", label: "6E-741", delay: 0.6 },
                  { top: "72%", left: "25%", color: "bg-amber-400", label: "9W-515", delay: 0.9 },
                ].map(blip => (
                  <motion.div
                    key={blip.label}
                    initial={{ opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: blip.delay + 0.8, duration: 0.4, type: "spring" }}
                    className="absolute"
                    style={{ top: blip.top, left: blip.left }}
                  >
                    <div className={`w-3 h-3 rounded-full ${blip.color} shadow-lg animate-pulse`} />
                    <div className="absolute top-4 left-0 text-[10px] font-mono text-white/40 whitespace-nowrap">{blip.label}</div>
                  </motion.div>
                ))}
                {/* Orbit arc */}
                <svg className="absolute inset-0 w-full h-full opacity-10" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <ellipse cx="50" cy="50" rx="45" ry="30" fill="none" stroke="rgb(139,92,246)" strokeWidth="0.4" strokeDasharray="3 2" />
                </svg>
              </motion.div>

              <motion.button
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2, duration: 0.5 }}
                onClick={handleNext}
                className="group flex items-center gap-3 mx-auto px-10 py-5 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-lg transition-all shadow-[0_0_40px_-8px_rgba(139,92,246,0.7)] hover:shadow-[0_0_50px_-6px_rgba(139,92,246,0.9)] cursor-pointer"
              >
                Explore the sky
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </motion.button>

              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.6 }}
                className="mt-5 text-xs text-white/20"
              >
                Live aircraft · ISS passes · Projection mode · Free to start
              </motion.p>
            </motion.div>
          )}

          {/* QUESTIONS */}
          {(step === "q0" || step === "q1") && (
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="w-full max-w-2xl mx-auto"
            >
              {/* Logo small */}
              <div className="flex items-center justify-center gap-3 mb-10">
                <img src="/panoraa-logo-icon-transparent.png" alt="Panoraa" className="h-10 w-10 object-contain drop-shadow-[0_0_8px_rgba(99,179,237,0.5)]" />
                <span className="font-['Space_Grotesk'] text-xl font-bold text-white/80">Panoraa</span>
              </div>

              {/* Progress */}
              <div className="mb-8">
                <div className="flex justify-between text-xs text-white/25 mb-2">
                  <span>{qIndex + 1} of {QUESTIONS.length}</span>
                  <Link href="/home">
                    <button className="text-white/25 hover:text-white/50 transition-colors cursor-pointer">Skip →</button>
                  </Link>
                </div>
                <div className="h-0.5 bg-white/5 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
                    animate={{ width: `${((qIndex + 1) / QUESTIONS.length) * 100}%` }}
                    transition={{ duration: 0.4 }}
                  />
                </div>
              </div>

              <h2 className="font-['Space_Grotesk'] text-3xl md:text-4xl font-bold mb-2 text-center">{question.heading}</h2>
              <p className="text-white/35 text-sm text-center mb-8">{question.sub}</p>

              <div className="grid grid-cols-2 gap-3 mb-8">
                {question.options.map(opt => {
                  const c = colorMap[opt.color];
                  const isSelected = selected === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => setSelected(opt.value)}
                      className={`flex flex-col items-start gap-3 p-5 rounded-2xl border text-left transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? `${c.bg} ring-1 ${c.ring} ${c.glow} border-transparent`
                          : "border-white/8 bg-white/[0.02] hover:bg-white/[0.05] hover:border-white/15"
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isSelected ? c.bg : "bg-white/5"} ${isSelected ? c.text : "text-white/40"} transition-colors`}>
                        <opt.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className={`font-['Space_Grotesk'] font-bold text-sm ${isSelected ? "text-white" : "text-white/60"} transition-colors`}>{opt.label}</div>
                        <div className="text-xs text-white/30 mt-0.5">{opt.desc}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-center">
                <button
                  onClick={handleNext}
                  disabled={!selected}
                  className={`flex items-center gap-2.5 px-9 py-4 rounded-full font-semibold text-base transition-all cursor-pointer ${
                    selected
                      ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-[0_0_28px_-6px_rgba(139,92,246,0.6)]"
                      : "bg-white/5 text-white/25 cursor-not-allowed"
                  }`}
                >
                  {step === "q1" ? "See my sky" : "Next"}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* DONE */}
          {step === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              className="text-center max-w-xl mx-auto"
            >
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="relative flex justify-center mb-8"
              >
                <div className="absolute inset-0 blur-3xl bg-purple-500/20 rounded-full" />
                <img
                  src="/panoraa-logo-icon-transparent.png"
                  alt="Panoraa"
                  className="relative h-24 w-24 object-contain drop-shadow-[0_0_28px_rgba(139,92,246,0.8)]"
                />
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="font-['Space_Grotesk'] text-4xl md:text-5xl font-black mb-4 bg-gradient-to-r from-blue-300 via-purple-300 to-cyan-300 bg-clip-text text-transparent"
              >
                Your sky is ready.
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55 }}
                className="text-white/50 text-lg mb-10 leading-relaxed"
              >
                Panoraa is personalised and waiting.
                <br />Start with one free hour — no card needed.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className="flex flex-col sm:flex-row gap-3 justify-center"
              >
                <button
                  onClick={handleEnter}
                  className="flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white font-bold text-base transition-all shadow-[0_0_36px_-8px_rgba(139,92,246,0.7)] cursor-pointer"
                >
                  Enter Panoraa
                  <ArrowRight className="w-4 h-4" />
                </button>
                <Link href="/sign-up">
                  <button className="flex items-center justify-center gap-2 px-8 py-4 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-white/70 hover:text-white font-medium text-base transition-all cursor-pointer">
                    Start free — 1 hour
                  </button>
                </Link>
              </motion.div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
