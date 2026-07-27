import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import roseBlush from "@/assets/flower-rose-purple.png";
import peony from "@/assets/flower-peony.png";
import hydrangea from "@/assets/flower-hydrangea.png";
import lily from "@/assets/flower-lily.png";
import dahlia from "@/assets/flower-dahlia.png";
import chrysanthemum from "@/assets/flower-chrysanthemum.png";
import iris from "@/assets/flower-iris.png";
import roseBlue from "@/assets/flower-rose-blue.png";
import foliage from "@/assets/foliage.png";
import giftBox from "@/assets/gift-box.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "A Bouquet for Jon — from Zoey" },
      {
        name: "description",
        content:
          "Type the little word to unlock a watercolour bouquet, a wrapped gift and a message written just for you.",
      },
      { property: "og:title", content: "A Bouquet for Jon — from Zoey" },
      {
        property: "og:description",
        content: "A soft, romantic watercolour bouquet that blooms when you enter the secret word.",
      },
    ],
  }),
  component: BouquetExperience,
});

/* ------------------------------------------------------------------ *
 * Bouquet composition
 * ------------------------------------------------------------------ */

const BLOOMS = [peony, roseBlush, hydrangea, dahlia, lily, chrysanthemum, iris, roseBlue];
const CODE = "143";
const COLS = 7;
const ROWS = 5;
const TOTAL = COLS * ROWS;
const FOLIAGE_EVERY = 5; // sprinkle greenery through the wall

/** Deterministic pseudo-random keeps SSR and client markup identical. */
function rand(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

type Bloom = {
  src: string;
  left: number;
  top: number;
  tilt: number;
  size: number;
  z: number;
  opacity: number;
  driftDur: number;
  driftDelay: number;
};

const WALL: Bloom[] = Array.from({ length: TOTAL }, (_, i) => {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  const isLeaf = i % FOLIAGE_EVERY === 3;
  return {
    src: isLeaf ? foliage : BLOOMS[i % BLOOMS.length],
    left: col * 15.5 - 12 + (rand(i + 1) - 0.5) * 9,
    top: row * 21 - 14 + (rand(i + 91) - 0.5) * 11,
    tilt: (rand(i + 313) - 0.5) * 26,
    size: (isLeaf ? 340 : 420) + rand(i + 777) * 190,
    z: Math.floor(rand(i + 55) * 10),
    opacity: isLeaf ? 0.5 : 0.72 + rand(i + 411) * 0.28,
    driftDur: 12 + rand(i + 900) * 10,
    driftDelay: -rand(i + 1200) * 12,
  };
});

/** Reveal order: centre-outward so the bouquet opens like a bloom. */
const ORDER = WALL.map((b, i) => ({
  i,
  d: Math.hypot(b.left + b.size / 40 - 44, b.top + b.size / 40 - 44) + rand(i) * 22,
}))
  .sort((a, b) => a.d - b.d)
  .map((o) => o.i);

/** Allows CSS custom properties in inline styles. */
function cssVars(
  style: Record<string, string | number | undefined>,
): React.CSSProperties {
  return Object.fromEntries(
    Object.entries(style).filter(([, value]) => value !== undefined),
  ) as React.CSSProperties;
}

type Stage = "keypad" | "bloom" | "gift" | "rebloom" | "letter";

/* ------------------------------------------------------------------ *
 * Flower wall — position never changes, only opacity
 * ------------------------------------------------------------------ */

function FlowerWall({ shown }: { shown: boolean[] }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="animate-breathe absolute inset-0">
        {WALL.map((b, i) => (
          <img
            key={i}
            src={b.src}
            alt=""
            aria-hidden="true"
            loading="lazy"
            width={816}
            height={816}
            className="flower-fade animate-drift absolute max-w-none object-contain"
            style={cssVars({
              left: `${b.left}%`,
              top: `${b.top}%`,
              width: `${b.size}px`,
              height: `${b.size}px`,
              zIndex: b.z,
              opacity: shown[i] ? b.opacity : 0,
              "--tilt": `${b.tilt}deg`,
              "--drift-dur": `${b.driftDur}s`,
              "--drift-delay": `${b.driftDelay}s`,
            })}
          />
        ))}
      </div>
      {/* Warm paper veil softens the wall and keeps text legible */}
      <div className="bg-veil absolute inset-0" />
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Experience
 * ------------------------------------------------------------------ */

function BouquetExperience() {
  const [stage, setStage] = useState<Stage>("keypad");
  const [entered, setEntered] = useState("");
  const [error, setError] = useState(false);
  const [shown, setShown] = useState<boolean[]>(() => Array(TOTAL).fill(false));
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  /** Staggered opacity fade across the whole wall. */
  const fadeWall = useCallback(
    (visible: boolean, stagger: number, onDone?: () => void) => {
      ORDER.forEach((idx, n) => {
        later(() => {
          setShown((prev) => {
            const next = [...prev];
            next[idx] = visible;
            return next;
          });
        }, n * stagger);
      });
      if (onDone) later(onDone, ORDER.length * stagger + 1700);
    },
    [later],
  );

  const runSequence = useCallback(() => {
    clearTimers();
    setStage("bloom");
    // Act I — the bouquet opens
    fadeWall(true, 70, () => {
      later(() => {
        // Act II — it parts to reveal the gift
        setStage("gift");
        fadeWall(false, 45);
        later(() => {
          // Act III — the bouquet closes back around the gift
          setStage("rebloom");
          fadeWall(true, 70, () => setStage("letter"));
        }, ORDER.length * 45 + 1600 + 2600);
      }, 1200);
    });
  }, [clearTimers, fadeWall, later]);

  useEffect(() => clearTimers, [clearTimers]);

  const press = (key: string) => {
    if (stage !== "keypad") return;
    setError(false);
    if (key === "del") {
      setEntered((v) => v.slice(0, -1));
      return;
    }
    if (entered.length >= CODE.length) return;
    const next = entered + key;
    setEntered(next);
    if (next.length === CODE.length) {
      if (next === CODE) {
        setTimeout(runSequence, 450);
      } else {
        setError(true);
        setTimeout(() => setEntered(""), 800);
      }
    }
  };

  const reset = () => {
    clearTimers();
    setShown(Array(TOTAL).fill(false));
    setEntered("");
    setError(false);
    setStage("keypad");
  };

  const corners = [
    { src: peony, style: { top: "-7%", left: "-9%" }, tilt: -12, size: 230 },
    { src: iris, style: { top: "-9%", right: "-10%" }, tilt: 14, size: 210 },
    { src: roseBlush, style: { bottom: "-8%", left: "-8%" }, tilt: 9, size: 240 },
    { src: dahlia, style: { bottom: "-10%", right: "-9%" }, tilt: -8, size: 250 },
    { src: foliage, style: { top: "30%", left: "-14%" }, tilt: 6, size: 260 },
    { src: foliage, style: { top: "26%", right: "-14%" }, tilt: -18, size: 250 },
  ];

  const giftVisible = stage === "gift" || stage === "rebloom";

  return (
    <main className="bg-paper-gradient relative h-[100dvh] w-screen overflow-hidden">
      <h1 className="sr-only">An interactive watercolour bouquet for Jon, from Zoey</h1>

      {/* ---------- Act 0 — the little word ---------- */}
      {stage === "keypad" && (
        <section className="relative z-30 flex h-full w-full items-center justify-center px-6">
          {corners.map((c, i) => (
            <img
              key={i}
              src={c.src}
              alt=""
              aria-hidden="true"
              loading="lazy"
              width={816}
              height={816}
              className="animate-drift pointer-events-none absolute object-contain opacity-70 blur-[0.3px]"
              style={cssVars({
                ...c.style,
                width: `${c.size}px`,
                height: `${c.size}px`,
                "--tilt": `${c.tilt}deg`,
                "--drift-dur": `${13 + i * 1.7}s`,
                "--drift-delay": `${-i * 2}s`,
              })}

            />
          ))}

          <div className="animate-rise relative z-10 flex w-full max-w-[19rem] flex-col items-center">
            <p className="text-ink-soft font-body text-[0.65rem] tracking-[0.42em] uppercase">
              From Zoey
            </p>
            <p className="text-ink font-display mt-3 text-5xl leading-none font-light tracking-wide">
              For Jon
            </p>
            <div className="bg-hairline my-5 h-px w-14" />
            <p className="text-ink-soft font-display text-lg italic">a little word</p>

            <div className="mt-7 flex gap-4" aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full transition-all duration-500 ${
                    error
                      ? "bg-rose-ink scale-110"
                      : entered.length > i
                        ? "bg-blush-deep scale-125"
                        : "bg-hairline"
                  }`}
                />
              ))}
            </div>

            <p
              aria-live="polite"
              className={`text-rose-ink font-display mt-4 h-5 text-sm italic transition-opacity duration-500 ${
                error ? "opacity-100" : "opacity-0"
              }`}
            >
              not quite the word…
            </p>

            <div className="mt-3 grid w-full grid-cols-3 gap-x-4 gap-y-3">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k, i) =>
                k === "" ? (
                  <span key={i} />
                ) : (
                  <button
                    key={i}
                    type="button"
                    onClick={() => press(k)}
                    aria-label={k === "del" ? "Delete" : k}
                    className="group border-hairline/70 bg-paper/60 text-ink font-display hover:border-blush-deep/60 hover:bg-paper focus-visible:ring-blush-deep/50 h-14 rounded-full border text-xl font-light backdrop-blur-sm transition-all duration-500 hover:shadow-soft focus-visible:ring-2 focus-visible:outline-none active:scale-[0.96]"
                  >
                    {k === "del" ? "←" : k}
                  </button>
                ),
              )}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Act II — the gift, sitting beneath the blooms ---------- */}
      {giftVisible && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="animate-veil relative flex flex-col items-center">
            <div className="bg-blush/70 animate-glow absolute top-1/2 h-64 w-64 -translate-y-1/2 rounded-full blur-3xl" />
            <img
              src={giftBox}
              alt="A cream watercolour gift box tied with a dusty rose ribbon"
              width={816}
              height={816}
              className="relative h-[clamp(200px,42vw,300px)] w-[clamp(200px,42vw,300px)] object-contain"
            />
            <p className="text-ink font-display relative mt-1 text-2xl font-light tracking-wide italic">
              for Jon
            </p>
          </div>
        </div>
      )}

      {/* ---------- The bouquet ---------- */}
      {stage !== "keypad" && <FlowerWall shown={shown} />}

      {/* ---------- Act III — the letter ---------- */}
      {stage === "letter" && (
        <div className="absolute inset-0 z-30 flex items-center justify-center p-6">
          <article className="animate-card-rise bg-paper/85 shadow-lift ring-hairline/60 w-full max-w-md rounded-[2rem] px-9 py-11 text-center ring-1 backdrop-blur-md">
            <p className="text-blush-deep font-body text-[0.6rem] tracking-[0.4em] uppercase">
              Your bouquet
            </p>
            <div className="bg-hairline mx-auto my-5 h-px w-12" />
            <h2 className="text-ink font-display text-3xl leading-snug font-light">
              Every flower here was picked for you.
            </h2>
            <p className="text-ink-soft font-body mt-5 text-[0.95rem] leading-relaxed">
              A special message for you, Jon. Some words are easier to say in petals — so consider
              this a whole garden of them.
            </p>
            <p className="text-ink font-display mt-6 text-xl italic">from Zoey, with love</p>
            <button
              type="button"
              onClick={reset}
              className="border-blush-deep/50 text-rose-ink hover:bg-blush/50 focus-visible:ring-blush-deep/50 mt-8 rounded-full border px-8 py-3 font-body text-[0.7rem] tracking-[0.28em] uppercase transition-all duration-500 focus-visible:ring-2 focus-visible:outline-none active:scale-[0.97]"
            >
              Again
            </button>
          </article>
        </div>
      )}
    </main>
  );
}
