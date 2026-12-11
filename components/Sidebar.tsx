import type { Account } from "@/lib/types";
import { getWinningDayStreak } from "@/lib/queries";
import SidebarClient from "./SidebarClient";

// Server wrapper: looks up the live winning-day streak, then renders the
// interactive sidebar / mobile menu.
export default async function Sidebar({ accounts }: { accounts: Account[] }) {
  let winningStreak = 0;
  try {
    winningStreak = await getWinningDayStreak();
  } catch {
    // Streak is a nicety — never break page rendering over it.
  }
  return <SidebarClient accounts={accounts} winningStreak={winningStreak} />;
}
