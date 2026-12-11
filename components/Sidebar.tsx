import type { Account } from "@/lib/types";
import { getWinningDayStreak } from "@/lib/queries";
import { getUser } from "@/lib/session";
import SidebarClient from "./SidebarClient";

// Server wrapper: looks up the live winning-day streak and the signed-in
// user, then renders the interactive sidebar / mobile menu.
export default async function Sidebar({ accounts }: { accounts: Account[] }) {
  let winningStreak = 0;
  let userName: string | null = null;
  try {
    const [streak, user] = await Promise.all([getWinningDayStreak(), getUser()]);
    winningStreak = streak;
    userName = user?.name || user?.username || null;
  } catch {
    // Streak / name are niceties — never break page rendering over them.
  }
  return <SidebarClient accounts={accounts} winningStreak={winningStreak} userName={userName} />;
}
