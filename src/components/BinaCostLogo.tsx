import React from "react";

interface BinaCostLogoProps {
  variant?: "icon" | "full";
  theme?: "dark" | "light";
  className?: string;
}

export function BinaCostLogo({
  variant = "full",
  theme = "dark",
  className = "",
}: BinaCostLogoProps) {
  const isDark = theme === "dark";

  const iconSvg = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={variant === "icon" ? `h-9 w-9 ${className}` : "h-9 w-9 shrink-0"}
      aria-hidden={variant === "full" ? "true" : undefined}
      role={variant === "icon" ? "img" : undefined}
    >
      {variant === "icon" && <title>Logo BinaCost</title>}
      <rect
        width="64"
        height="64"
        rx="14"
        fill={isDark ? "#0F766E" : "#132A23"}
      />
      {/* Architectural vertical pillar of B */}
      <rect x="16" y="15" width="9" height="34" rx="2.5" fill="#FFFFFF" />
      {/* Upper structural block of B */}
      <path
        d="M27 15H38.5C43.2 15 47 18.4 47 22.8C47 27.1 43.2 30.5 38.5 30.5H27V15Z"
        fill={isDark ? "#A7F3D0" : "#10B981"}
      />
      {/* Lower structural block of B */}
      <path
        d="M27 33H40C45 33 49 36.6 49 41C49 45.4 45 49 40 49H27V33Z"
        fill="#FFFFFF"
      />
      {/* Precision cost-control indicator notch */}
      <rect
        x="31"
        y="20.5"
        width="7.5"
        height="4.5"
        rx="1.5"
        fill={isDark ? "#0F766E" : "#132A23"}
      />
      <rect
        x="31"
        y="38.5"
        width="9.5"
        height="5"
        rx="1.5"
        fill={isDark ? "#0F766E" : "#132A23"}
      />
    </svg>
  );

  if (variant === "icon") {
    return iconSvg;
  }

  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      {iconSvg}
      <div className="leading-none">
        <div
          className={`text-xl font-bold tracking-tight ${
            isDark ? "text-white" : "text-[#132A23]"
          }`}
        >
          Bina<span className={isDark ? "text-emerald-300" : "text-[#0F766E]"}>Cost</span>
        </div>
        <div
          className={`text-[10px] font-semibold tracking-wider uppercase mt-1 ${
            isDark ? "text-emerald-200/80" : "text-[#52605B]"
          }`}
        >
          Cost Control Konstruksi
        </div>
      </div>
    </div>
  );
}
