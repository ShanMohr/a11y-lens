/**
 * The A11Y Lens mark: a dashed focus ring around a lens split into light and dark halves,
 * reading as both "focus" and "contrast". Source artwork: public/icons/icon.svg.
 */
export function LogoMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 128 128" aria-hidden="true" focusable="false">
      <rect width="128" height="128" rx="28" fill="#0E1013" />
      <circle
        cx="64"
        cy="64"
        r="41"
        fill="none"
        stroke="#3DD6C6"
        strokeWidth="9"
        strokeDasharray="17 9.4"
        strokeLinecap="round"
        transform="rotate(-78 64 64)"
      />
      <path d="M64 37a27 27 0 010 54z" fill="#F7F6F2" />
      <path d="M64 37a27 27 0 000 54z" fill="#2A3038" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="al-wordmark">
      A11Y<span className="al-wordmark__lens">Lens</span>
    </span>
  );
}
