"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  Brush,
  Circle,
  Crop,
  Eraser,
  Hand,
  LayoutTemplate,
  Lasso,
  MousePointer2,
  PaintBucket,
  PanelsTopLeft,
  PenTool,
  Pipette,
  Square,
  Type,
  WandSparkles,
} from "lucide-react";

const sidebarTools = [
  { name: "Select", icon: MousePointer2 },
  { name: "Pen", icon: PenTool },
  { name: "Lasso", icon: Lasso },
  { name: "Magic select", icon: WandSparkles },
  { name: "Crop", icon: Crop },
  { name: "Eyedropper", icon: Pipette },
  { name: "Brush", icon: Brush },
  { name: "Erase", icon: Eraser },
  { name: "Fill", icon: PaintBucket },
  { name: "Text", icon: Type },
  { name: "Rectangle", icon: Square },
  { name: "Pan", icon: Hand },
];

export default function DesignToolSidebar() {
  const [activeTool, setActiveTool] = useState("Select");
  const [color, setColor] = useState("#c4b5fd");
  const { username } = useParams<{ username: string }>();
  const pathname = usePathname();
  const pageLinks = [
    { name: "Studio", href: `/studio/${username}`, icon: PanelsTopLeft },
    { name: "Templates", href: `/templates/${username}`, icon: LayoutTemplate },
  ];

  return (
    <aside
      aria-label="Studio navigation and design tools"
      className="fixed left-3 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-1 rounded-lg border border-white/10 bg-[#181818] p-1.5 text-white shadow-xl xl:flex"
    >
      {pageLinks.map(({ name, href, icon: Icon }) => {
        const isActive = pathname === href || pathname.startsWith(`${href}/`);

        return (
          <Link
            key={name}
            href={href}
            title={name}
            aria-label={name}
            aria-current={isActive ? "page" : undefined}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
              isActive
                ? "bg-white/20 text-white"
                : "text-white/70 hover:bg-white/10 hover:text-white"
            }`}
          >
            <Icon className="h-4 w-4" strokeWidth={1.7} />
          </Link>
        );
      })}
      <div aria-hidden="true" className="my-1 h-px w-6 bg-white/20" />
      {sidebarTools.map(({ name, icon: Icon }) => (
        <button
          key={name}
          type="button"
          title={name}
          aria-label={name}
          aria-pressed={activeTool === name}
          onClick={() => setActiveTool(name)}
          className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
            activeTool === name
              ? "bg-white/20 text-white"
              : "text-white/70 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon className="h-4 w-4" strokeWidth={1.7} />
        </button>
      ))}
      <div className="relative mt-2 h-8 w-8">
        <Circle
          aria-hidden="true"
          className="absolute left-0 top-0 h-5 w-5 fill-white text-white"
        />
        <label
          title="Choose tool color"
          className="absolute bottom-0 right-0 h-5 w-5 cursor-pointer overflow-hidden rounded-full border border-white/70"
          style={{ backgroundColor: color }}
        >
          <span className="sr-only">Choose tool color</span>
          <input
            type="color"
            value={color}
            onChange={(event) => setColor(event.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            aria-label="Choose tool color"
          />
        </label>
      </div>
    </aside>
  );
}
