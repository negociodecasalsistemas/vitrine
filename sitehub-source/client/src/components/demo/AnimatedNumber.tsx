import { useEffect, useRef, useState } from "react";

const NUMBER = /(\d+(?:[.,]\d+)?)/g;

function decimalsOf(raw: string) {
  const [, dec] = raw.split(/[.,]/);
  return dec ? dec.length : 0;
}

function format(value: number, raw: string) {
  const dec = decimalsOf(raw);
  const fixed = value.toFixed(dec);
  const [int, frac] = fixed.split(".");
  const withGroup = int.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return frac ? `${withGroup},${frac}` : withGroup;
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Anima o primeiro número de um texto ("12 mil" → 0 → 12 mil) quando
 * o elemento entra na tela. Textos com mais de um número ficam estáticos.
 */
export default function AnimatedNumber({ value, duration = 1600 }: { value: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const groups = value.match(NUMBER) ?? [];
  const animatable = groups.length === 1;

  useEffect(() => {
    const el = ref.current;
    if (!el || !animatable) return;
    const raw = groups[0];
    const target = parseFloat(raw.replace(",", "."));
    if (!Number.isFinite(target) || target === 0) return;

    let frame = 0;
    let started = false;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        setDisplay(value.replace(raw, format(target * easeOut(t), raw)));
        if (t < 1) frame = requestAnimationFrame(tick);
        else setDisplay(value);
      };
      frame = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting) && !started) {
          started = true;
          setDisplay(value.replace(raw, format(0, raw)));
          run();
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {animatable ? display : value}
    </span>
  );
}
