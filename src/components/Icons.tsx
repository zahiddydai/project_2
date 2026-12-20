export function DribbbleIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M8.56 2.75c4.37 6.03 6.02 9.42 8.03 17.72" />
      <path d="M19.13 5.09C15.22 9.14 10 10.44 2.25 10.94" />
      <path d="M21.75 12.84c-6.62-1.41-12.14 1-16.38 6.32" />
    </svg>
  );
}

export function MailOutlineIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="4.5" width="19" height="15" rx="2" />
      <path d="M3 6l9 7 9-7" />
    </svg>
  );
}

export function UpArrowIcon({className = 'w-4 h-4'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 19V5" />
      <path d="M6.5 10.5L12 5l5.5 5.5" />
    </svg>
  );
}

export function ProjectArtwork({visualKey}: {visualKey: 'fieldnotes' | 'kanso' | 'sketchbook' | 'paperline'}) {
  if (visualKey === 'fieldnotes') {
    return (
      <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="200" fill="#F8F8F8" />
        <rect x="44" y="34" width="232" height="132" rx="10" fill="#FFFFFF" stroke="#181818" strokeWidth="1.5" />
        <line x1="72" y1="68" x2="176" y2="68" stroke="#181818" strokeWidth="4" strokeLinecap="round" />
        <line x1="72" y1="90" x2="236" y2="90" stroke="#D4D4D4" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="72" y1="104" x2="220" y2="104" stroke="#D4D4D4" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="72" y1="118" x2="196" y2="118" stroke="#D4D4D4" strokeWidth="2.5" strokeLinecap="round" />
        <rect x="72" y="136" width="66" height="14" rx="7" fill="none" stroke="#181818" strokeWidth="1.5" />
      </svg>
    );
  }

  if (visualKey === 'kanso') {
    return (
      <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="200" fill="#F8F8F8" />
        <circle cx="160" cy="100" r="56" fill="#FFFFFF" stroke="#181818" strokeWidth="1.5" />
        <path
          d="M128 112c14-26 50-26 64 0"
          fill="none"
          stroke="#181818"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="160" cy="78" r="7" fill="#181818" />
        <line x1="126" y1="128" x2="194" y2="128" stroke="#181818" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (visualKey === 'sketchbook') {
    return (
      <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
        <rect width="320" height="200" fill="#F8F8F8" />
        <path
          d="M84 146c20-34 52-46 74-18 18 23 48-28 78-62"
          fill="none"
          stroke="#181818"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="116" cy="76" r="14" fill="#181818" />
        <circle cx="214" cy="126" r="20" fill="#FFFFFF" stroke="#181818" strokeWidth="2.5" />
        <path d="M206 128c4 5 12 5 16 0" fill="none" stroke="#181818" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
      <rect width="320" height="200" fill="#F8F8F8" />
      <rect x="66" y="36" width="128" height="128" rx="8" fill="#FFFFFF" stroke="#181818" strokeWidth="1.5" />
      <rect x="126" y="54" width="128" height="92" rx="8" fill="#FFFFFF" stroke="#181818" strokeWidth="1.5" />
      <line x1="148" y1="80" x2="218" y2="80" stroke="#181818" strokeWidth="3" strokeLinecap="round" />
      <line x1="148" y1="98" x2="232" y2="98" stroke="#D4D4D4" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="148" y1="114" x2="206" y2="114" stroke="#D4D4D4" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
