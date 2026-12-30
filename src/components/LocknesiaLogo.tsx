interface LocknesiaLogoProps {
  className?: string;
}

export function LocknesiaLogo({ className = '' }: LocknesiaLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      {/* Flat crisp Smart Key mark with signal wave — no SVG gradient */}
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M11 8.5C14.8 4.8 21.2 4.8 25 8.5"
          stroke="#60A5FA"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M14.2 11.4C16.3 9.4 19.7 9.4 21.8 11.4"
          stroke="#93C5FD"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <rect
          x="10.5"
          y="14"
          width="15"
          height="18"
          rx="4"
          fill="#0E1422"
          stroke="#60A5FA"
          strokeWidth="2"
        />
        <circle cx="18" cy="21" r="2.1" fill="#60A5FA" />
        <rect x="16.9" y="22.8" width="2.2" height="4.4" rx="1" fill="#F1F5F9" />
      </svg>

      {/* LOCKNESIA wordmark where 'O' is a minimalist padlock silhouette */}
      <span className="font-display text-lg font-bold tracking-[0.06em] text-white inline-flex items-center">
        <span>L</span>
        <span className="inline-flex items-center justify-center mx-[1px]" aria-label="O">
          <svg
            width="15"
            height="17"
            viewBox="0 0 18 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="-mt-[2px]"
          >
            <path
              d="M5 8.5V6.2C5 3.88 6.79 2 9 2C11.21 2 13 3.88 13 6.2V8.5"
              stroke="#60A5FA"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <rect
              x="2.2"
              y="8.2"
              width="13.6"
              height="10.2"
              rx="2.5"
              fill="#0E1422"
              stroke="#F1F5F9"
              strokeWidth="1.9"
            />
            <circle cx="9" cy="12.6" r="1.4" fill="#60A5FA" />
            <path d="M9 13.7V15.5" stroke="#60A5FA" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </span>
        <span>CKNESIA</span>
      </span>
    </span>
  );
}
