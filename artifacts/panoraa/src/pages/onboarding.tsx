import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { useUser } from "@clerk/react";
import { Plane, Satellite, Eye, Tv2, Home, Trees, Building2, MapPin, Projector, ChevronRight, Sparkles } from "lucide-react";

interface Question {
  id: string;
  question: string;
  options: { label: string; value: string; icon: React.ReactNode; desc?: string }[];
}

const QUESTIONS: Question[] = [
  {
    id: "userType",
    question: "What describes you best?",
    options: [
      { label: "Aviation Enthusiast", value: "aviation_enthusiast", icon: <Plane className="w-6 h-6" />, desc: "I love tracking flights overhead" },
      { label: "Aspiring Pilot", value: "aspiring_pilot", icon: <Plane className="w-6 h-6" />, desc: "Training or studying aviation" },
      { label: "Licensed Pilot / ATC", value: "licensed_pilot", icon: <Plane className="w-6 h-6" />, desc: "I work in aviation professionally" },
      { label: "Stargazer / Astronomer", value: "stargazer", icon: <Satellite className="w-6 h-6" />, desc: "Satellites, ISS and the night sky" },
      { label: "Just Exploring", value: "explorer", icon: <Eye className="w-6 h-6" />, desc: "Curious to see what this is" },
    ],
  },
  {
    id: "useCase",
    question: "How do you plan to use Panoraa?",
    options: [
      { label: "Watch aircraft overhead", value: "watch_aircraft", icon: <Plane className="w-6 h-6" /> },
      { label: "ISS & satellite tracking", value: "satellite_tracking", icon: <Satellite className="w-6 h-6" /> },
      { label: "Project onto my ceiling", value: "project_ceiling", icon: <Tv2 className="w-6 h-6" /> },
      { label: "All of the above", value: "all", icon: <Sparkles className="w-6 h-6" /> },
    ],
  },
  {
    id: "trackingBase",
    question: "Where do you usually track from?",
    options: [
      { label: "Home rooftop", value: "home_rooftop", icon: <Home className="w-6 h-6" /> },
      { label: "Open field / countryside", value: "open_field", icon: <Trees className="w-6 h-6" /> },
      { label: "Urban balcony", value: "urban_balcony", icon: <Building2 className="w-6 h-6" /> },
      { label: "I move around", value: "mobile", icon: <MapPin className="w-6 h-6" /> },
    ],
  },
  {
    id: "hasProjector",
    question: "Do you have a projector?",
    options: [
      { label: "Yes, ready to project", value: "yes", icon: <Projector className="w-6 h-6" />, desc: "I can start projecting right now" },
      { label: "Not yet, but interested", value: "not_yet", icon: <Projector className="w-6 h-6" />, desc: "Planning to get one" },
      { label: "No, I'll use the screen", value: "no", icon: <Eye className="w-6 h-6" />, desc: "Screen is fine for me" },
    ],
  },
];

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [, setLocation] = useLocation();
  const { user } = useUser();

  const question = QUESTIONS[step];
  const isLast = step === QUESTIONS.length - 1;
  const progress = ((step) / QUESTIONS.length) * 100;

  const handleSelect = (value: string) => {
    setSelected(value);
  };

  const handleNext = async () => {
    if (!selected) return;
    const newAnswers = { ...answers, [question.id]: selected };
    setAnswers(newAnswers);
    setSelected(null);

    if (!isLast) {
      setStep(s => s + 1);
      return;
    }

    // Last step — save answers
    setSaving(true);
    try {
      // First provision user
      await fetch(`${BASE}/api/users/provision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          email: user?.primaryEmailAddress?.emailAddress ?? "",
          name: user?.fullName ?? user?.firstName ?? "",
          avatarUrl: user?.imageUrl ?? "",
        }),
      });

      // Save onboarding answers
      await fetch(`${BASE}/api/users/onboarding`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(newAnswers),
      });
    } catch {
      // Non-fatal — proceed to pricing anyway
    } finally {
      setSaving(false);
      setLocation("/pricing");
    }
  };

  const handleSkip = () => {
    setLocation("/pricing");
  };

  return (
    <div className="min-h-screen bg-[#080b14] text-white flex flex-col items-center justify-center px-4 relative overflow-hidden">
      {/* Background blobs */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/15 blur-[120px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[30%] h-[50%] bg-purple-600/15 blur-[150px] rounded-full" />
      </div>

      <div className="relative z-10 w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex flex-col items-center gap-3 mb-6">
            <img src="/panoraa-logo-icon-transparent.png" alt="Panoraa" className="h-20 w-20 object-contain drop-shadow-[0_0_18px_rgba(99,179,237,0.65)]" />
            <span className="font-['Space_Grotesk'] text-2xl font-bold bg-gradient-to-r from-white via-blue-100 to-purple-200 bg-clip-text text-transparent">Panoraa</span>
          </div>
          <p className="text-white/40 text-sm">Let's personalise your experience</p>
        </div>

        {/* Progress bar */}
        <div className="mb-10">
          <div className="flex items-center justify-between text-xs text-white/30 mb-2">
            <span>Question {step + 1} of {QUESTIONS.length}</span>
            <button onClick={handleSkip} className="text-white/30 hover:text-white/60 transition-colors cursor-pointer">
              Skip setup →
            </button>
          </div>
          <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            />
          </div>
        </div>

        {/* Question */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          >
            <h2 className="font-['Space_Grotesk'] text-3xl md:text-4xl font-bold mb-8 text-center leading-tight">
              {question.question}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {question.options.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => handleSelect(opt.value)}
                  className={`group flex items-start gap-4 p-5 rounded-2xl border text-left transition-all cursor-pointer ${
                    selected === opt.value
                      ? "border-purple-500/60 bg-purple-500/10 shadow-[0_0_20px_-5px_rgba(168,85,247,0.3)]"
                      : "border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20"
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                    selected === opt.value ? "bg-purple-500/20 text-purple-300" : "bg-white/5 text-white/40 group-hover:text-white/60"
                  }`}>
                    {opt.icon}
                  </div>
                  <div>
                    <div className={`font-semibold font-['Space_Grotesk'] text-sm transition-colors ${
                      selected === opt.value ? "text-white" : "text-white/70 group-hover:text-white"
                    }`}>
                      {opt.label}
                    </div>
                    {opt.desc && (
                      <div className="text-xs text-white/30 mt-0.5">{opt.desc}</div>
                    )}
                  </div>
                  {selected === opt.value && (
                    <div className="ml-auto shrink-0 w-5 h-5 rounded-full bg-purple-500 flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Next button */}
        <motion.div className="mt-8 flex justify-center" layout>
          <button
            onClick={handleNext}
            disabled={!selected || saving}
            className={`flex items-center gap-3 px-8 py-4 rounded-full font-semibold text-base transition-all cursor-pointer ${
              selected && !saving
                ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white shadow-[0_0_25px_-5px_rgba(139,92,246,0.5)]"
                : "bg-white/5 text-white/30 cursor-not-allowed"
            }`}
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving…
              </>
            ) : (
              <>
                {isLast ? "Launch Panoraa" : "Next"}
                <ChevronRight className="w-5 h-5" />
              </>
            )}
          </button>
        </motion.div>
      </div>
    </div>
  );
}
