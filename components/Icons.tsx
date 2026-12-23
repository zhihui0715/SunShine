import type { MemoryType } from "@/lib/memory";

interface IconProps {
  className?: string;
}

export function SunMark({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4.5" fill="currentColor" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function TypeIcon({ type, className }: { type: MemoryType; className?: string }) {
  if (type === "movie") {
    return (
      <svg
        className={className}
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <rect x="2" y="3" width="12" height="10" rx="1.6" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M5 3v10M11 3v10M2 6.3h3M11 6.3h3M2 9.7h3M11 9.7h3"
          stroke="currentColor"
          strokeWidth="1.2"
        />
      </svg>
    );
  }
  if (type === "song") {
    return (
      <svg
        className={className}
        width="14"
        height="14"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M6.2 11.7V4.1l6.6-1.4v7.6"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="4.5" cy="11.9" r="1.9" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="11.1" cy="10.5" r="1.9" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg
      className={className}
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4.2 5.2h7.6a2.7 2.7 0 0 1 2.6 2.1l.6 2.9a1.8 1.8 0 0 1-3.1 1.6l-1.4-1.4H5.5l-1.4 1.4A1.8 1.8 0 0 1 1 10.2l.6-2.9a2.7 2.7 0 0 1 2.6-2.1Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path d="M4.9 7.8v1.9M3.95 8.75h1.9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <circle cx="10.9" cy="8.1" r="0.8" fill="currentColor" />
      <circle cx="9.6" cy="9.3" r="0.8" fill="currentColor" />
    </svg>
  );
}

export function StarIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill={filled ? "currentColor" : "none"}
      aria-hidden="true"
    >
      <path
        d="M8 1.6l1.95 3.95 4.35.63-3.15 3.07.74 4.34L8 11.54l-3.89 2.05.74-4.34L1.7 6.18l4.35-.63L8 1.6Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SearchIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="7" cy="7" r="4.8" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10.7 10.7L14 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg
      className={className}
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
