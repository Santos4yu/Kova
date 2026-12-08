import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const avg = (list) => (list.length ? list.reduce((sum, x) => sum + x, 0) / list.length : 0);
export const one = (x) => (Math.round(x * 10) / 10).toFixed(1);
export const ordinal = (n) => {
  const tail = n % 100;
  if (tail >= 11 && tail <= 13) return `${n}th`;
  return n + ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
};

// Defense ranks are shown easiest first: #1 allows the most. The data keeps
// the existing code's order (1 = allows the fewest), so screens flip it here.
export const easyRank = (rank, teams = 30) => teams + 1 - rank;
