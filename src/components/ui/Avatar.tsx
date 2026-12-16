import { initials } from "@/lib/format";

// Same guest always gets the same colours - it's just a hash of the name.
const PALETTE: ReadonlyArray<{ bg: string; text: string }> = [
  { bg: "#dbe7fb", text: "#2b4c8c" },
  { bg: "#eef6c8", text: "#5c6e12" },
  { bg: "#fde3d7", text: "#9a4a22" },
  { bg: "#ede1fb", text: "#5f3a99" },
  { bg: "#d9efe0", text: "#1f6b45" },
  { bg: "#fdeec8", text: "#8a5f10" },
  { bg: "#fbdfe8", text: "#9c2b52" },
  { bg: "#d7f0f2", text: "#16616e" },
];

export function avatarColors(name: string): { bg: string; text: string } {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length] ?? PALETTE[0]!;
}

export interface AvatarProps {
  name: string;
  size?: "sm" | "md";
}

export function Avatar({ name, size = "md" }: AvatarProps) {
  const colors = avatarColors(name);
  const dimensions = size === "sm" ? "h-9 w-9 text-[11px]" : "h-10 w-10 text-xs";
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${dimensions}`}
      style={{ backgroundColor: colors.bg, color: colors.text }}
    >
      {initials(name)}
    </span>
  );
}
