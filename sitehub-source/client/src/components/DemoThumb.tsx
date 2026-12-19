import { memo, useEffect, useRef, useState } from "react";
import type { Niche } from "@/data/types";
import { paletteById, type Palette } from "@/data/palettes";
import DemoSite from "./demo/DemoSite";
import { cn } from "@/lib/utils";
import type { SiteContent } from "@shared/siteContent";

const BASE = 1440;

function DemoThumbBase({
  niche,
  palette,
  offset = 0,
  className = "",
  content,
  whatsapp,
}: {
  niche: Niche;
  palette?: Palette;
  offset?: number;
  className?: string;
  content?: SiteContent | null;
  whatsapp?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  const pal = palette ?? paletteById(niche.defaultColor);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(entries => setWidth(entries[0].contentRect.width));
    ro.observe(el);
    const io = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const scale = width ? width / BASE : 0;

  return (
    <div ref={ref} className={cn("relative overflow-hidden", className)}>
      {visible && scale > 0 && (
        <div
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 origin-top-left"
          style={{ width: BASE, transform: `scale(${scale}) translateY(-${offset / scale}px)` }}
        >
          <DemoSite niche={niche} palette={pal} embedded content={content} whatsapp={whatsapp} />
        </div>
      )}
    </div>
  );
}

export default memo(DemoThumbBase);
