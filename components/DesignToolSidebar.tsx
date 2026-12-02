"use client";

import Link from "next/link";
import { useParams, usePathname, useSearchParams } from "next/navigation";
import { useClerk, useUser } from "@clerk/nextjs";
import {
  ChartNoAxesColumn,
  Globe2,
  House,
  LayoutGrid,
  Settings,
  Sparkles,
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
    { name: "Dashboard", href: `/dashboard/${username}`, icon: House },
    { name: "Templates", href: `/templates/${username}`, icon: LayoutGrid },
    { name: "My Websites", href: `/saved/${username}`, icon: Globe2 },
    {
      name: "Analytics",
      href: `/dashboard/${username}?view=analytics`,
      icon: ChartNoAxesColumn,
    },
  ];

  return (
    <aside
      aria-label="Main navigation"
      className="fixed inset-y-0 left-0 z-[60] hidden w-60 flex-col overflow-hidden border-r border-violet-100 bg-gradient-to-b from-[#faf9ff] via-white to-white px-4 py-6 text-slate-800 shadow-sm xl:flex"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-20 size-64 rounded-full bg-violet-100/70"
      />

      <Link
        href={`/templates/${username}`}
        aria-label="7 Wingz home"
        className="relative mb-8 flex items-center gap-2.5 px-1"
      >
        <span
          aria-hidden="true"
          className="h-7 w-4 -skew-x-[28deg] rounded-sm bg-gradient-to-b from-violet-400 to-violet-700"
        />
        <span className="text-lg font-bold tracking-tight text-slate-900">
          7 Wingz
        </span>
      </Link>

      <nav aria-label="Workspace" className="relative space-y-1">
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
              className={`flex h-10 items-center gap-3 rounded-xl px-2.5 text-sm transition-colors ${
                isActive
                  ? "bg-violet-100 text-violet-800"
                  : "text-slate-600 hover:bg-violet-50 hover:text-slate-900"
              }`}
            >
              <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.8} />
              <span>{name}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => openUserProfile()}
          className="flex h-10 w-full items-center gap-3 rounded-xl px-2.5 text-sm text-slate-600 transition-colors hover:bg-violet-50 hover:text-slate-900"
        >
          <Settings className="h-[17px] w-[17px] shrink-0" strokeWidth={1.8} />
          <span>Settings</span>
        </button>
      </nav>

      <div className="relative mt-auto">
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
