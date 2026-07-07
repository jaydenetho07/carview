import { BRAND_NAME } from "@config/brand";

/**
 * Circular camera-path ring around a dot: the lap the camera takes
 * around the car. Stroke picks up currentColor; the dot is the accent.
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="17"
        stroke="#FF5C1A"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray="80 27"
        transform="rotate(-45 24 24)"
      />
      <circle cx="24" cy="24" r="6" fill="currentColor" />
      <circle cx="38.5" cy="9.5" r="4.5" fill="#FF5C1A" />
    </svg>
  );
}

export function LogoWordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="font-display text-2xl tracking-wide text-primary">
        {BRAND_NAME.toUpperCase()}
      </span>
    </span>
  );
}
