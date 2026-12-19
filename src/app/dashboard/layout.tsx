
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  ShoppingCart,
  TrendingDown,
  History,
  ChartNoAxesCombined,
  Activity,
  BarChart3,
  Menu,
  X,
  Wallet,
  ChevronRight,
  Star,
} from "lucide-react";

const navigation = [
  {
    title: "MAIN MENU",
    items: [
      {
        name: "Dashboard",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        name: "Portfolio & Holdings",
        href: "/dashboard/holdings",
        icon: BriefcaseBusiness,
      },
      {
        name: "Watchlist",
        href: "/dashboard/watchlist",
        icon: Star,
      },
      {
        name: "Buy Stocks",
        href: "/dashboard/buy",
        icon: ShoppingCart,
      },
      {
        name: "Sell Stocks",
        href: "/dashboard/sell",
        icon: TrendingDown,
      },
      {
        name: "Transaction History",
        href: "/dashboard/transactions",
        icon: History,
      },
    ],
  },
  {
    title: "ANALYSIS & TOOLS",
    items: [
      {
        name: "Multi-Asset Charts",
        href: "/dashboard/multi-asset",
        icon: ChartNoAxesCombined,
      },
      {
        name: "Indicators & Strategies",
        href: "/dashboard/indicators",
        icon: Activity,
      },
      {
        name: "Technical Analytics",
        href: "/dashboard/analytics",
        icon: BarChart3,
      },
    ],
  },
];

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = () => (
    <div className="flex h-full flex-col bg-[#080d1b] text-white">
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-purple-600">
          <Wallet size={22} />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-wide">
            Trade<span className="text-blue-400">Pro</span>
          </h1>
          <p className="text-[10px] tracking-[2px] text-gray-500">
            SMART TRADING PLATFORM
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        {navigation.map((section) => (
          <div key={section.title} className="mb-8">
            <p className="mb-3 px-3 text-[10px] font-bold tracking-[2px] text-gray-500">
              {section.title}
            </p>

            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" &&
                    pathname.startsWith(item.href + "/"));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`group flex items-center justify-between rounded-xl px-3 py-3 text-sm transition-all ${
                      active
                        ? "bg-blue-600/20 text-blue-400 ring-1 ring-blue-500/30"
                        : "text-gray-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={18} />
                      <span>{item.name}</span>
                    </span>

                    {active && <ChevronRight size={16} />}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl bg-gradient-to-r from-blue-600/20 to-purple-600/20 p-4">
          <p className="text-sm font-semibold text-white">
            Trade-Pro Simulator
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Practice trading with virtual money.
          </p>
          <p className="mt-3 text-[10px] text-gray-500">
            EDUCATIONAL SIMULATION
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0b1120] text-white">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 border-r border-white/10 lg:block">
        <SidebarContent />
      </aside>

      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-[#080d1b] px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
            <Wallet size={19} />
          </div>
          <span className="text-lg font-bold">
            Trade<span className="text-blue-400">Pro</span>
          </span>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/10"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      {mobileOpen && (
        <>
          <button
            className="fixed inset-0 z-40 bg-black/70 lg:hidden"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
          />

          <aside className="fixed inset-y-0 left-0 z-50 w-72 shadow-2xl lg:hidden">
            <SidebarContent />
          </aside>
        </>
      )}

      <main className="min-h-screen min-w-0 lg:ml-72">
        {children}
      </main>
    </div>
  );
}
