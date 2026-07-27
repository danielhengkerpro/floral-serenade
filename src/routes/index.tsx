import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import roseP from "@/assets/flower-rose-purple.png";
import peony from "@/assets/flower-peony.png";
import hydrangea from "@/assets/flower-hydrangea.png";
import lily from "@/assets/flower-lily.png";
import dahlia from "@/assets/flower-dahlia.png";
import chrysanthemum from "@/assets/flower-chrysanthemum.png";
import iris from "@/assets/flower-iris.png";
import roseB from "@/assets/flower-rose-blue.png";
import giftBox from "@/assets/gift-box.png";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "A Bouquet for Jon — From Zoey" },
      {
        name: "description",
        content:
          "Enter the secret code to unlock a watercolor flower bouquet, a wrapped gift and a hidden message.",
      },
      { property: "og:title", content: "A Bouquet for Jon — From Zoey" },
      {
        property: "og:description",
        content: "A romantic interactive flower bouquet animation. Enter the code to open your gift.",
      },
    ],
  }),
  component: BouquetExperience,
});

const FLOWERS = [roseP, peony, hydrangea, lily, dahlia, chrysanthemum, iris, roseB];
const CODE = "143";
const COLS = 8;
const ROWS = 6;
const TOTAL = COLS * ROWS;

/** Deterministic pseudo-random so SSR and client markup match exactly. */
function rand(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

type Petal = {
  src: string;
  left: number;
  top: number;
  rotate: number;
  size: number;
  z: number;
};

/** One dense wall of huge, overlapping flowers. Position is fixed; only opacity animates. */
const PETALS: Petal[] = Array.from({ length: TOTAL }, (_, i) => {
  const col = i % COLS;
  const row = Math.floor(i / COLS);
  return {
    src: FLOWERS[i % FLOWERS.length],
    // ~12% horizontal / ~15% vertical spacing with a -10% offset and random jitter
    left: col * 12 - 10 + (rand(i + 1) - 0.5) * 8,
    top: row * 15 - 10 + (rand(i + 91) - 0.5) * 9,
    rotate: (rand(i + 313) - 0.5) * 30, // -15deg .. +15deg
    size: 440 + rand(i + 777) * 140,
    z: Math.floor(rand(i + 55) * 10),
  };
});

/** Shuffled reveal order so flowers appear from all directions at once. */
const ORDER = PETALS.map((_, i) => i).sort((a, b) => rand(a + 5) - rand(b + 5));

type Stage = "keypad" | "bloom" | "gift" | "rebloom" | "card";

function FlowerWall({ shown }: { shown: boolean[] }) {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {PETALS.map((p, i) => (
        <img
          key={i}
          src={p.src}
          alt=""
          aria-hidden="true"
          loading="lazy"
          width={768}
          height={768}
          className="flower-fade absolute max-w-none object-contain"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            width: `${p.size}px`,
            height: `${p.size}px`,
            transform: `rotate(${p.rotate}deg)`,
            zIndex: p.z,
            opacity: shown[i] ? 1 : 0,
          }}
        />
      ))}
    </div>
  );
}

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

  /** Staggered fade of the whole wall, one flower at a time. */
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
      if (onDone) later(onDone, ORDER.length * stagger + 900);
    },
    [later],
  );

  const runSequence = useCallback(() => {
    clearTimers();
    setStage("bloom");
    // Stage 2 — flowers fade in (40ms stagger)
    fadeWall(true, 40, () => {
      // Stage 3 — everything fades out, gift box alone
      setStage("gift");
      fadeWall(false, 18);
      later(() => {
        // Stage 4 — flowers return, gift fades away behind them
        setStage("rebloom");
        fadeWall(true, 50, () => setStage("card"));
      }, ORDER.length * 18 + 800 + 3000);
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
    if (entered.length >= 3) return;
    const next = entered + key;
    setEntered(next);
    if (next.length === 3) {
      if (next === CODE) {
        setTimeout(runSequence, 350);
      } else {
        setError(true);
        setTimeout(() => setEntered(""), 700);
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

  const decorative = useMemo(
    (): Array<{ src: string; rot: number; top?: string; left?: string; right?: string; bottom?: string }> => [
      { src: roseP, top: "-3%", left: "-4%", rot: -12 },
      { src: iris, top: "-6%", right: "-4%", rot: 14 },
      { src: peony, bottom: "-6%", left: "-5%", rot: 8 },
      { src: roseB, bottom: "-4%", right: "-5%", rot: -10 },
      { src: hydrangea, top: "38%", left: "-7%", rot: 6 },
      { src: dahlia, top: "34%", right: "-7%", rot: -6 },
    ],
    [],
  );

  return (
    <main className="bg-sky-gradient relative h-screen w-screen overflow-hidden">
      <h1 className="sr-only">An interactive flower bouquet gift for Jon, from Zoey</h1>

      {/* STAGE 1 — keypad */}
      {stage === "keypad" && (
        <section className="animate-soft-pop relative z-30 flex h-full w-full items-center justify-center px-6">
          {decorative.map((d, i) => (
            <img
              key={i}
              src={d.src}
              alt=""
              aria-hidden="true"
              loading="lazy"
              width={768}
              height={768}
              className="pointer-events-none absolute h-[150px] w-[150px] object-contain opacity-80"
              style={{
                top: d.top,
                left: d.left,
                right: d.right,
                bottom: d.bottom,
                transform: `rotate(${d.rot}deg)`,
              }}
            />
          ))}

          <div className="relative z-10 flex w-full max-w-xs flex-col items-center">
            <p className="text-ink-soft text-sm tracking-[0.35em] uppercase">From: Zoey</p>
            <p className="text-ink mt-1 font-serif text-4xl">For: Jon</p>
            <p className="text-ink-soft mt-2 text-sm italic">a little word</p>

            <div className="mt-7 flex gap-3">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className={`h-11 w-11 rounded-xl border transition-colors duration-200 ${
                    error
                      ? "border-burgundy bg-burgundy/15"
                      : entered.length > i
                        ? "border-ink bg-ink"
                        : "border-keypad-border bg-keypad-surface"
                  }`}
                />
              ))}
            </div>

            <p
              className={`text-burgundy mt-3 h-5 text-xs transition-opacity ${
                error ? "opacity-100" : "opacity-0"
              }`}
            >
              that's not the little word
            </p>

            <div className="mt-2 grid w-full grid-cols-3 gap-3">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k, i) =>
                k === "" ? (
                  <span key={i} />
                ) : (
                  <button
                    key={i}
                    type="button"
                    onClick={() => press(k)}
                    aria-label={k === "del" ? "Delete" : k}
                    className="bg-keypad-surface border-keypad-border text-ink shadow-soft hover:bg-sky-1 h-14 rounded-2xl border text-xl font-medium transition-colors active:scale-95"
                  >
                    {k === "del" ? "⌫" : k}
                  </button>
                ),
              )}
            </div>
          </div>
        </section>
      )}

      {/* STAGE 3 — gift box (under the flower wall so returning flowers cover it) */}
      {(stage === "gift" || stage === "rebloom") && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="animate-soft-pop relative flex flex-col items-center">
            <img
              src={giftBox}
              alt="A cream gift box with a burgundy ribbon, labelled for Jon"
              width={768}
              height={768}
              className="h-[280px] w-[280px] object-contain drop-shadow-2xl"
            />
            <div className="bg-sky-3/70 -mt-4 h-8 w-52 rounded-[50%] blur-xl" />
            <p className="text-ink mt-1 font-serif text-2xl">For Jon</p>
          </div>
        </div>
      )}

      {/* STAGES 2/4/5 — the flower wall */}
      {stage !== "keypad" && <FlowerWall shown={shown} />}

      {/* STAGE 5 — message card */}
      {stage === "card" && (
        <div className="absolute inset-0 z-30 flex items-end justify-center p-6 sm:items-center">
          <div className="animate-card-rise bg-card-green shadow-lift w-full max-w-md rounded-[25px] p-8 text-center">
            <h2 className="text-primary-foreground font-serif text-2xl">🌸 Your Bouquet 🌸</h2>
            <p className="text-primary-foreground/90 mt-4 leading-relaxed">
              A special message for you, Jon. From Zoey with love.
            </p>
            <button
              type="button"
              onClick={reset}
              className="bg-keypad-surface text-card-green-deep shadow-soft mt-7 rounded-full px-7 py-3 text-sm font-semibold transition-transform active:scale-95"
            >
              Start Over
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
