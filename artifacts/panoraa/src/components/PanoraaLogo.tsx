interface PanoraaLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  showName?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs:  { icon: "h-7 w-7",  text: "text-lg",   gap: "gap-2" },
  sm:  { icon: "h-9 w-9",  text: "text-xl",   gap: "gap-2.5" },
  md:  { icon: "h-11 w-11", text: "text-2xl",  gap: "gap-3" },
  lg:  { icon: "h-14 w-14", text: "text-3xl",  gap: "gap-3" },
  xl:  { icon: "h-20 w-20", text: "text-4xl",  gap: "gap-4" },
  "2xl": { icon: "h-28 w-28", text: "text-6xl", gap: "gap-4" },
};

export function PanoraaLogo({ size = "sm", showName = true, className = "" }: PanoraaLogoProps) {
  const s = SIZE_MAP[size];
  return (
    <div className={`flex items-center ${s.gap} ${className}`}>
      <div className="relative shrink-0">
        <div className="absolute inset-0 bg-blue-500/30 blur-md rounded-full" />
        <img
          src="/logo.svg"
          alt="Panoraa"
          className={`relative ${s.icon} object-contain drop-shadow-[0_0_10px_rgba(99,130,246,0.7)]`}
        />
      </div>
      {showName && (
        <span
          className={`font-['Space_Grotesk'] font-bold tracking-wide bg-gradient-to-r from-white via-blue-100 to-purple-300 bg-clip-text text-transparent ${s.text}`}
        >
          Panoraa
        </span>
      )}
    </div>
  );
}
