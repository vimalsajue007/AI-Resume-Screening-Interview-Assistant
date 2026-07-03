import React from "react";

/**
 * The screening dial — this app's signature visual motif. Renders a match
 * score as a radial gauge rather than a plain number, echoing the idea of a
 * needle settling on a verdict after a candidate has been "screened."
 */
export default function ScoreDial({ score, size = 72, label }) {
  const radius = (size - 10) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(100, score)) / 100;
  const offset = circumference * (1 - progress);

  let color = "#16A34A"; // success
  if (score < 50) color = "#DC2626"; // danger
  else if (score < 75) color = "#C026D3"; // accent fuchsia (moderate)

  return (
    <div className="inline-flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#E6E0F5" strokeWidth="6" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.6s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="font-mono font-semibold text-ink" style={{ fontSize: size * 0.24 }}>
            {Math.round(score)}
          </span>
        </div>
      </div>
      {label && <span className="text-xs text-muted mt-1">{label}</span>}
    </div>
  );
}
