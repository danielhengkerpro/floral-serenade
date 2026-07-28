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
import photo1 from "@/assets/photo-1.jpg";
import photo2 from "@/assets/photo-2.jpg";
import photo3 from "@/assets/photo-3.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "A Bouquet for Jon — from Zoey" },
      {
        name: "description",
        content:
          "Enter the little word and watch a watercolour flower gate open, a gift unwrap into a rain of petals, and a love letter bloom.",
      },
      { property: "og:title", content: "A Bouquet for Jon — from Zoey" },
      {
        property: "og:description",
        content:
          "A romantic watercolour experience: a flower gate, a gift box, a petal rain and a little gallery of us.",
      },
    ],
  }),
  component: BouquetExperience,
});

/* ------------------------------------------------------------------ *
 * Shared helpers
 * ------------------------------------------------------------------ */

const BLOOMS = [peony, roseBlush, hydrangea, dahlia, lily, chrysanthemum, iris, roseBlue];
const CODE = "123456";

/** Deterministic pseudo-random keeps SSR and client markup identical. */
function rand(seed: number) {
  const x = Math.sin(seed * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

function cssVars(style: Record<string, string | number | undefined>): React.CSSProperties {
  return Object.fromEntries(
    Object.entries(style).filter(([, value]) => value !== undefined),
  ) as React.CSSProperties;
}

type Stage = "keypad" | "gate" | "part" | "burst" | "fall" | "gallery";

/* ------------------------------------------------------------------ *
 * The flower gate — two halves that meet in the middle
 * ------------------------------------------------------------------ */

type GateBloom = {
  src: string;
  left: number;
  top: number;
  size: number;
  tilt: number;
  z: number;
  opacity: number;
  driftDur: number;
  driftDelay: number;
};

function buildGate(side: 0 | 1): GateBloom[] {
  return Array.from({ length: 22 }, (_, i) => {
    const s = i + side * 500;
    const col = i % 3;
    const row = Math.floor(i / 3);
    const isLeaf = i % 5 === 2;
    return {
      src: isLeaf ? foliage : BLOOMS[(i + side * 3) % BLOOMS.length],
      left: col * 34 - 8 + (rand(s + 1) - 0.5) * 22,
      top: row * 14.5 - 10 + (rand(s + 61) - 0.5) * 12,
      size: (isLeaf ? 260 : 330) + rand(s + 131) * 170,
      tilt: (rand(s + 211) - 0.5) * 30,
      z: Math.floor(rand(s + 311) * 10),
      opacity: isLeaf ? 0.55 : 0.78 + rand(s + 411) * 0.22,
      driftDur: 12 + rand(s + 511) * 9,
      driftDelay: -rand(s + 611) * 12,
    };
  });
}

const GATE_LEFT = buildGate(0);
const GATE_RIGHT = buildGate(1);

function GatePanel({ side, closed }: { side: "left" | "right"; closed: boolean }) {
  const blooms = side === "left" ? GATE_LEFT : GATE_RIGHT;
  const open = side === "left" ? "translateX(-104%)" : "translateX(104%)";
  return (
    <div
      className={`gate-panel pointer-events-none absolute top-0 bottom-0 w-[62%] ${
        side === "left" ? "left-0" : "right-0"
      }`}
      style={{ transform: closed ? "translateX(0)" : open }}
      aria-hidden="true"
    >
      <div className="animate-breathe absolute inset-0">
        {blooms.map((b, i) => (
          <img
            key={i}
            src={b.src}
            alt=""
            loading="lazy"
            width={816}
            height={816}
            className="animate-drift absolute max-w-none object-contain"
            style={cssVars({
              left: `${b.left}%`,
              top: `${b.top}%`,
              width: `${b.size}px`,
              height: `${b.size}px`,
              zIndex: b.z,
              opacity: b.opacity,
              "--tilt": `${b.tilt}deg`,
              "--drift-dur": `${b.driftDur}s`,
              "--drift-delay": `${b.driftDelay}s`,
            })}
          />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Petal rain
 * ------------------------------------------------------------------ */

type Petal = {
  src: string;
  size: number;
  tx: number; // vw offset from centre
  ty: number; // vh offset from centre
  sc: number;
  rot: number;
  sway: number;
  spin: number;
  throwDelay: number;
  fallDelay: number;
};

const PETAL_COUNT = 74;

const PETALS: Petal[] = (() => {
  const list = Array.from({ length: PETAL_COUNT }, (_, i) => {
    const isLeaf = i % 6 === 4;
    return {
      src: isLeaf ? foliage : BLOOMS[i % BLOOMS.length],
      size: (isLeaf ? 90 : 110) + rand(i + 7) * 130,
      tx: (rand(i + 21) - 0.5) * 116,
      // spread over the upper 2/3 of the screen, denser toward the top
      ty: -62 + rand(i + 41) * 96,
      sc: 0.6 + rand(i + 71) * 0.75,
      rot: (rand(i + 91) - 0.5) * 200,
      sway: (rand(i + 111) - 0.5) * 160,
      spin: 60 + rand(i + 131) * 320,
      throwDelay: rand(i + 151) * 0.5,
      fallDelay: 0,
    };
  });
  // Topmost petals begin their descent first.
  [...list]
    .map((p, i) => ({ i, ty: p.ty }))
    .sort((a, b) => a.ty - b.ty)
    .forEach((entry, rank) => {
      list[entry.i].fallDelay = rank * 0.032 + rand(entry.i + 171) * 0.12;
    });
  return list;
})();

const FALL_TOTAL_MS = (PETAL_COUNT * 0.032 + 0.12 + 2.9) * 1000;

function PetalRain({ falling }: { falling: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {PETALS.map((p, i) => (
        <img
          key={i}
          src={p.src}
          alt=""
          aria-hidden="true"
          width={816}
          height={816}
          className={`absolute max-w-none object-contain ${
            falling ? "animate-petal-fall" : "animate-petal-throw"
          }`}
          style={cssVars({
            left: "50%",
            top: "58%",
            width: `${p.size}px`,
            height: `${p.size}px`,
            marginLeft: `${-p.size / 2}px`,
            marginTop: `${-p.size / 2}px`,
            "--tx": `${p.tx}vw`,
            "--ty": `${p.ty}vh`,
            "--sc": p.sc,
            "--rot": `${p.rot}deg`,
            "--sway": `${p.sway}px`,
            "--spin": `${p.spin}deg`,
            "--throw-delay": `${p.throwDelay}s`,
            "--fall-delay": `${p.fallDelay}s`,
          })}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Experience
 * ------------------------------------------------------------------ */

const GALLERY = [
  { src: photo1, alt: "Watercolour of two people walking hand in hand through falling petals", caption: "every ordinary walk" },
  { src: photo2, alt: "Watercolour of two teacups beside a jug of peonies at golden hour", caption: "every quiet morning" },
  { src: photo3, alt: "Watercolour of two people watching a starry sky over a field of wildflowers", caption: "every late night sky" },
];

function BouquetExperience() {
  const [stage, setStage] = useState<Stage>("keypad");
  const [entered, setEntered] = useState("");
  const [error, setError] = useState(false);
  const [giftOpening, setGiftOpening] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(setTimeout(fn, ms));
  }, []);

  const runSequence = useCallback(() => {
    clearTimers();
    // Act I — the gate closes in from both sides
    setStage("gate");
    // Act II — it parts again, revealing the gift
    later(() => setStage("part"), 3000);
    // Act III — the gift opens
    later(() => setGiftOpening(true), 5400);
    // Act IV — petals are thrown up…
    later(() => setStage("burst"), 5900);
    // …then rain down, topmost first
    later(() => setStage("fall"), 7600);
    // Act V — the gallery
    later(() => setStage("gallery"), 7600 + FALL_TOTAL_MS * 0.62);
  }, [clearTimers, later]);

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
        later(runSequence, 500);
      } else {
        setError(true);
        later(() => setEntered(""), 850);
      }
    }
  };

  const reset = () => {
    clearTimers();
    setEntered("");
    setError(false);
    setGiftOpening(false);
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

  const gateActive = stage === "gate" || stage === "part";
  const giftVisible = stage === "part";

  return (
    <main className="bg-paper-gradient relative h-[100dvh] w-screen overflow-hidden">
      <h1 className="sr-only">An interactive watercolour bouquet for Jon, from Zoey</h1>

      {/* ---------- Act 0 — the little word ---------- */}
      {stage === "keypad" && (
        <section className="relative z-30 flex h-full w-full items-center justify-center overflow-y-auto px-6 py-8">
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

            <div className="mt-6 flex gap-3" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((i) => (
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
              className={`text-rose-ink font-display mt-3 h-5 text-sm italic transition-opacity duration-500 ${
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
                    className="group border-hairline/70 bg-paper/60 text-ink font-display hover:border-blush-deep/60 hover:bg-paper focus-visible:ring-blush-deep/50 hover:shadow-soft h-14 rounded-full border text-xl font-light backdrop-blur-sm transition-all duration-500 focus-visible:ring-2 focus-visible:outline-none active:scale-[0.96]"
                  >
                    {k === "del" ? "←" : k}
                  </button>
                ),
              )}
            </div>
          </div>
        </section>
      )}

      {/* ---------- Act II — the gift beneath the parting gate ---------- */}
      {giftVisible && (
        <div className="absolute inset-0 z-10 flex items-center justify-center">
          <div className="animate-veil relative flex flex-col items-center">
            <div className="bg-blush/70 animate-glow absolute top-1/2 h-64 w-64 -translate-y-1/2 rounded-full blur-3xl" />
            <img
              src={giftBox}
              alt="A cream watercolour gift box tied with a dusty rose ribbon"
              width={816}
              height={816}
              className={`relative h-[clamp(200px,42vw,300px)] w-[clamp(200px,42vw,300px)] object-contain ${
                giftOpening ? "animate-gift-open" : ""
              }`}
            />
            <p
              className={`text-ink font-display relative mt-1 text-2xl font-light tracking-wide italic transition-opacity duration-700 ${
                giftOpening ? "opacity-0" : "opacity-100"
              }`}
            >
              for Jon
            </p>
          </div>
        </div>
      )}

      {/* ---------- Acts I & II — the flower gate ---------- */}
      {gateActive && (
        <>
          <GatePanel side="left" closed={stage === "gate"} />
          <GatePanel side="right" closed={stage === "gate"} />
          <div className="bg-veil pointer-events-none absolute inset-0 z-[5]" />
        </>
      )}

      {/* ---------- Act IV — petals thrown, then raining down ---------- */}
      {(stage === "burst" || stage === "fall") && <PetalRain falling={stage === "fall"} />}

      {/* ---------- Act V — the gallery ---------- */}
      {stage === "gallery" && (
        <div className="absolute inset-0 z-30 overflow-y-auto px-6 py-10">
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <p
              className="animate-gallery-in text-blush-deep font-body text-[0.6rem] tracking-[0.4em] uppercase"
              style={cssVars({ "--in-delay": "0s" })}
            >
              Us, in watercolour
            </p>
            <h2
              className="animate-gallery-in text-ink font-display mt-4 text-4xl leading-tight font-light sm:text-5xl"
              style={cssVars({ "--in-delay": "0.15s" })}
            >
              Every petal that fell
              <span className="block italic">was a thing I love about you.</span>
            </h2>

            <div className="mt-10 grid w-full gap-6 sm:grid-cols-3">
              {GALLERY.map((g, i) => (
                <figure
                  key={i}
                  className="animate-gallery-in bg-paper/80 ring-hairline/60 shadow-soft rounded-[1.6rem] p-3 ring-1 backdrop-blur-sm"
                  style={cssVars({ "--in-delay": `${0.35 + i * 0.18}s` })}
                >
                  <img
                    src={g.src}
                    alt={g.alt}
                    loading="lazy"
                    width={1024}
                    height={1280}
                    className="h-56 w-full rounded-[1.2rem] object-cover sm:h-64"
                  />
                  <figcaption className="text-ink-soft font-display mt-3 text-lg italic">
                    {g.caption}
                  </figcaption>
                </figure>
              ))}
            </div>

            <p
              className="animate-gallery-in text-ink-soft font-body mx-auto mt-10 max-w-xl text-[0.95rem] leading-relaxed"
              style={cssVars({ "--in-delay": "0.95s" })}
            >
              A special message for you, Jon. Some words are easier to say in petals — so consider
              this a whole garden of them: a gate that only opens for you, a gift I've been keeping,
              and a sky that rains flowers whenever you're near.
            </p>
            <p
              className="animate-gallery-in text-ink font-display mt-6 text-2xl italic"
              style={cssVars({ "--in-delay": "1.1s" })}
            >
              from Zoey, with love
            </p>

            <button
              type="button"
              onClick={reset}
              className="animate-gallery-in border-blush-deep/50 text-rose-ink hover:bg-blush/50 focus-visible:ring-blush-deep/50 font-body mt-8 mb-4 rounded-full border px-8 py-3 text-[0.7rem] tracking-[0.28em] uppercase transition-all duration-500 focus-visible:ring-2 focus-visible:outline-none active:scale-[0.97]"
              style={cssVars({ "--in-delay": "1.25s" })}
            >
              Again
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
