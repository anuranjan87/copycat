"use client";

import Link from "next/link";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import {
  ChartNoAxesColumn,
  Globe2,
  House,
  LayoutGrid,
  Megaphone,
  Settings,
  Sparkles,
  Tags,
} from "lucide-react";

export default function DesignToolSidebar() {
  const { username } = useParams<{ username: string }>();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { openUserProfile } = useClerk();
  const { user } = useUser();
  const displayName =
    user?.fullName?.trim() || user?.username?.trim() || username;
  const initials = displayName
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const navigation = [
    { name: "Chatbot", href: `/studio/${username}`, icon: House },
    { name: "Dashboard", href: `/dashboard/${username}`, icon: House },
    { name: "Templates", href: `/templates/${username}`, icon: LayoutGrid },
    {
      name: "Analytics",
      href: `/dashboard/${username}?view=analytics`,
      icon: ChartNoAxesColumn,
    },
    { name: "Google Ads", href: `/marketing/${username}`, icon: Megaphone },
    { name: "Saved Items", href: `/saved/${username}`, icon: Globe2 },
    { name: "Pricing", href: `/pricing/${username}`, icon: Tags },
  ];

  return (
    <aside
      aria-label="Main navigation"
      className="fixed inset-x-0 bottom-0 z-[60] flex h-16 flex-row items-center border-t border-violet-100 bg-white/95 px-2 text-slate-800 shadow-lg backdrop-blur xl:inset-y-0 xl:left-0 xl:right-auto xl:h-auto xl:w-60 xl:flex-col xl:items-stretch xl:overflow-hidden xl:border-r xl:border-t-0 xl:bg-gradient-to-b xl:from-[#faf9ff] xl:via-white xl:to-white xl:px-4 xl:py-6 xl:shadow-sm"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-20 hidden size-64 rounded-full bg-violet-100/70 xl:block"
      />

      <Link
        href={`/templates/${username}`}
        aria-label="7 Wingz home"
        className="relative mb-8 hidden items-center gap-2.5 px-1 xl:flex"
      >
        <span
          aria-hidden="true"
          className="h-7 w-4 -skew-x-[28deg] rounded-sm bg-gradient-to-b from-violet-400 to-violet-700"
        />
        <span className="text-lg font-bold tracking-tight text-slate-900">
          7 Wingz
        </span>
      </Link>

      <nav
        aria-label="Workspace"
        className="relative flex w-full items-center justify-around gap-1 overflow-x-auto xl:flex-col xl:items-stretch xl:justify-start xl:space-y-1 xl:overflow-visible"
      >
        {navigation.map(({ name, href, icon: Icon }) => {
          const route = href.split(/[?#]/)[0];
          const isDashboardRoute =
            pathname === `/dashboard/${username}` ||
            pathname.startsWith(`/dashboard/${username}/`);
          const isActive =
            (name === "Dashboard" &&
              isDashboardRoute &&
              searchParams.get("view") !== "analytics") ||
            (name === "Analytics" &&
              isDashboardRoute &&
              searchParams.get("view") === "analytics") ||
            (name !== "Dashboard" &&
              name !== "Analytics" &&
              (pathname === route || pathname.startsWith(`${route}/`)));

          return (
            <Link
              key={name}
              href={href}
              aria-current={isActive ? "page" : undefined}
              className={`flex h-11 min-w-10 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[9px] transition-colors xl:h-10 xl:flex-row xl:justify-start xl:gap-3 xl:px-2.5 xl:text-sm ${
                isActive
                  ? "bg-violet-100 text-violet-800"
                  : "text-slate-600 hover:bg-violet-50 hover:text-slate-900"
              }`}
            >
              <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.8} />
              <span className="whitespace-nowrap">{name}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => openUserProfile()}
          className="flex h-11 min-w-10 shrink-0 flex-col items-center justify-center gap-1 rounded-xl px-2 text-[9px] text-slate-600 transition-colors hover:bg-violet-50 hover:text-slate-900 xl:h-10 xl:w-full xl:flex-row xl:justify-start xl:gap-3 xl:px-2.5 xl:text-sm"
        >
          <Settings className="h-[17px] w-[17px] shrink-0" strokeWidth={1.8} />
          <span className="whitespace-nowrap">Settings</span>
        </button>
      </nav>

      <div className="relative hidden xl:mt-auto xl:block">
        <div className="rounded-2xl bg-violet-100/80 p-3.5">
          <Sparkles className="mb-2 h-5 w-5 fill-violet-500 text-violet-500" />
          <p className="text-sm font-semibold text-slate-900">Create with AI</p>
          <p className="mt-1 text-[11px] leading-4 text-slate-600">
            Turn your idea into a stunning website in seconds.
          </p>
          <Link
            href={`/studio/${username}`}
            className="mt-3 flex h-8 items-center justify-center gap-1.5 rounded-full bg-slate-950 px-3 text-[11px] font-medium text-white transition-colors hover:bg-slate-800"
          >
            Try AI Builder
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className="mt-5 flex min-w-0 items-center gap-2.5 px-1">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-violet-600 text-[11px] font-semibold text-white">
            {initials || "U"}
          </span>
          <span className="truncate text-[11px] font-medium text-slate-700">
            {displayName}
          </span>
          <span aria-hidden="true" className="ml-auto text-slate-500">
            ⌄
          </span>
        </div>
      </div>
    </aside>
  );
}
