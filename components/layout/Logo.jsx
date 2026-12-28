import Link from "next/link";

export default function Logo({ onDark = false, compact = false, alwaysWordmark = false }) {
  return (
    // The logo has black letters, so dark mode puts it on the same white plate as the footer.
    <Link href="/" className="flex shrink-0 items-center select-none [html.dark_&]:rounded-xl [html.dark_&]:bg-white [html.dark_&]:px-2 [html.dark_&]:py-1.5 sm:[html.dark_&]:px-3" aria-label="TECH 24 home">
      <img
        src="/brand/tech247-logo.png?v=6"
        alt="TECH 24 — Where Technology Meets Trust"
        width={compact ? 140 : 180}
        height={compact ? 48 : 62}
        className={`block h-auto w-auto object-contain ${
          compact ? "max-h-10 max-w-[9rem] sm:max-h-11 sm:max-w-[10rem]" : "max-h-9 max-w-[7.5rem] sm:max-h-14 sm:max-w-[13.5rem]"
        }`}
        decoding="async"
      />
    </Link>
  );
}
