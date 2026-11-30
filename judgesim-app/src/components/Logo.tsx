import Link from "next/link";

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" aria-hidden="true">
      <circle cx="15" cy="15" r="12" fill="none" stroke="#28336a" strokeWidth="4" />
      <path d="M15 3a12 12 0 0 1 11.4 15.7" fill="none" stroke="#4F7CFF" strokeWidth="4" strokeLinecap="round" />
      <path d="M26.4 18.7A12 12 0 0 1 9 25.4" fill="none" stroke="#A07FFF" strokeWidth="4" strokeLinecap="round" />
      <circle cx="15" cy="15" r="3" fill="#EEF1FF" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link className="logo" href={href}>
      <LogoMark />
      JUDGEsim
    </Link>
  );
}
