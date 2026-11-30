// Everything public about the platform lives here. Contact channels come from env vars,
// so you can change them in Vercel without touching code. Empty values are hidden.
export const SITE = {
  name: "JUDGEsim",
  tagline: "Practice locally. Learn globally.",
  description:
    "An independent, privacy-focused AI platform that prepares FIRST Tech Challenge teams for judging interviews.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
};

export type Channel = { key: string; label: string; value: string; href: string };

export function contactChannels(): Channel[] {
  const c: Channel[] = [];
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const experts = process.env.NEXT_PUBLIC_EXPERTS_EMAIL;
  const privacy = process.env.NEXT_PUBLIC_PRIVACY_EMAIL;
  if (email) c.push({ key: "email", label: "General questions", value: email, href: `mailto:${email}` });
  if (experts) c.push({ key: "experts", label: "Experts and judges", value: experts, href: `mailto:${experts}` });
  if (privacy) c.push({ key: "privacy", label: "Privacy requests", value: privacy, href: `mailto:${privacy}` });
  const links: [string, string, string | undefined][] = [
    ["telegram", "Telegram", process.env.NEXT_PUBLIC_TELEGRAM_URL],
    ["instagram", "Instagram", process.env.NEXT_PUBLIC_INSTAGRAM_URL],
    ["discord", "Discord", process.env.NEXT_PUBLIC_DISCORD_URL],
    ["youtube", "YouTube", process.env.NEXT_PUBLIC_YOUTUBE_URL],
  ];
  for (const [key, label, href] of links) {
    if (href && href.startsWith("https://")) c.push({ key, label, value: href.replace(/^https:\/\/(www\.)?/, ""), href });
  }
  return c;
}

export const privacyEmail = () => process.env.NEXT_PUBLIC_PRIVACY_EMAIL || process.env.NEXT_PUBLIC_CONTACT_EMAIL || "";
