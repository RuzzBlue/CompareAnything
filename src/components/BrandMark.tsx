interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 38 }: BrandMarkProps) {
  return (
    <svg
      className="brand-svg"
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="11" fill="#1F1B17" />
      <rect x="8" y="9" width="8.5" height="18" rx="3" fill="#F8F1E7" />
      <rect x="19.5" y="9" width="8.5" height="18" rx="3" fill="#F8F1E7" fillOpacity="0.5" />
      <circle cx="27" cy="27" r="6" fill="#D65732" />
      <path
        d="M24.3 27L26.2 28.9L29.7 25.1"
        stroke="#FFF9F3"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
