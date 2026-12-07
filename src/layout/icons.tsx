import type { ReactNode } from 'react';

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const CalendarIcon = () => (
  <Icon>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M4 10h16M8 3v4M16 3v4" />
  </Icon>
);

export const StudentsIcon = () => (
  <Icon>
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
    <path d="M16 5.2a3.2 3.2 0 0 1 0 5.6M18 14.8c1.8.7 3 2.4 3 5.2" />
  </Icon>
);

export const CalculatorIcon = () => (
  <Icon>
    <rect x="5" y="3" width="14" height="18" rx="2" />
    <path d="M8 7h8M8 12h.01M12 12h.01M16 12h.01M8 16h.01M12 16h.01M16 16h.01" />
  </Icon>
);

export const SignOutIcon = () => (
  <Icon>
    <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
    <path d="M15 8l4 4-4 4M19 12H9" />
  </Icon>
);

export const SettingsIcon = () => (
  <Icon>
    <path d="M10.3 4.3c.4-1.8 2.9-1.8 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.4 1.8 2.9 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.8 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-2.9 1.8-3.4 0a1.7 1.7 0 0 0-2.6-1c-1.5.9-3.3-.8-2.4-2.4a1.7 1.7 0 0 0-1-2.6c-1.8-.4-1.8-2.9 0-3.4a1.7 1.7 0 0 0 1-2.5c-.9-1.5.8-3.3 2.4-2.4 1 .6 2.3.1 2.6-1.1z" />
    <circle cx="12" cy="12" r="3" />
  </Icon>
);

export function ExternalLinkIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
      <path d="M11 13 20 4M14 4h6v6" />
    </svg>
  );
}

/** A small cartoon bunny with a bow; shown beside the title in the pink theme. */
export function BunnyIcon({ size = 30 }: { size?: number }) {
  const line = '#7a3a52';
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <g fill="#fff" stroke={line} strokeWidth="1.6" strokeLinejoin="round">
        <ellipse cx="14" cy="10" rx="4.2" ry="9" transform="rotate(-8 14 10)" />
        <ellipse cx="27" cy="9.5" rx="4.2" ry="9" transform="rotate(10 27 9.5)" />
        <ellipse cx="20.5" cy="25" rx="14" ry="11.5" />
      </g>
      <ellipse cx="14.3" cy="10.5" rx="1.9" ry="6" fill="#f6a5c0" transform="rotate(-8 14.3 10.5)" />
      <ellipse cx="26.7" cy="10" rx="1.9" ry="6" fill="#f6a5c0" transform="rotate(10 26.7 10)" />
      <circle cx="14.5" cy="25" r="1.7" fill={line} />
      <circle cx="26.5" cy="25" r="1.7" fill={line} />
      <ellipse cx="20.5" cy="28.4" rx="2" ry="1.4" fill="#f27aa6" />
      <path d="M20.5 29.8v1.6M18 32c1 .9 2 .9 2.5 0M23 32c-1 .9-2 .9-2.5 0" fill="none" stroke={line} strokeWidth="1.1" strokeLinecap="round" />
      <circle cx="10" cy="29" r="2.4" fill="#f9bfd2" opacity="0.8" />
      <circle cx="31" cy="29" r="2.4" fill="#f9bfd2" opacity="0.8" />
      <g fill="#f0568f" stroke={line} strokeWidth="1.2" strokeLinejoin="round">
        <path d="M29.5 14.5 36 11.5v7.5z" />
        <path d="M29.5 14.5 23 11.5v7.5z" />
        <circle cx="29.5" cy="14.7" r="2" />
      </g>
    </svg>
  );
}
