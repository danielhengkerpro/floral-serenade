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
import giftBox from "@/assets/gift-box.png";
import photo1 from "@/assets/photo-1.jpg";
import photo2 from "@/assets/photo-2.jpg";
import photo3 from "@/assets/photo-3.jpg";
import photo4 from "@/assets/photo-4.jpg";
import photo5 from "@/assets/photo-5.jpg";
import photo6 from "@/assets/photo-6.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "A Bouquet for Jon — from Zoey" },
      {
        name: "description",
        content:
          "Enter the little word and watch a watercolour flower gate slide open, a gift unwrap into a rain of petals, and a love letter bloom.",
      },
      { property: "og:title", content: "A Bouquet for Jon — from Zoey" },
      {
        property: "og:description",
        content:
          "A romantic watercolour experience: a sliding flower gate, a gift box, a petal rain and a gallery of us.",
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
 * The flower gate — two dense halves sliding in from far off-screen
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

const GATE_COLS = 4;
const GATE_ROWS = 9;

function buildGate(side: 0 | 1): GateBloom[] {
  return Array.from({ length: GATE_COLS * GATE_ROWS }, (_, i) => {
    const s = i + side * 500;
    const col = i % GATE_COLS;
    const row = Math.floor(i / GATE_COLS);
    return {
      src: BLOOMS[(i * 3 + side * 5) % BLOOMS.length],
      left: (col * 100) / GATE_COLS - 12 + (rand(s + 1) - 0.5) * 18,
      top: (row * 100) / GATE_ROWS - 10 + (rand(s + 61) - 0.5) * 9,
      size: 300 + rand(s + 131) * 190,
      tilt: (rand(s + 211) - 0.5) * 34,
      z: Math.floor(rand(s + 311) * 10),
      opacity: 0.84 + rand(s + 411) * 0.16,
      driftDur: 12 + rand(s + 511) * 9,
      driftDelay: -rand(s + 611) * 12,
    };
  });
}

const GATE_LEFT = buildGate(0);
const GATE_RIGHT = buildGate(1);

function GatePanel({ side, closed }: { side: "left" | "right"; closed: boolean }) {
  const blooms = side === "left" ? GATE_LEFT : GATE_RIGHT;
  const away = side === "left" ? "translateX(-102%)" : "translateX(102%)";
  return (
    <div
      className={`gate-panel pointer-events-none absolute top-0 bottom-0 w-[51%] ${
        side === "left" ? "left-0" : "right-0"
      }`}
      style={{ transform: closed ? "translateX(0)" : away }}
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
  tx: number;
  ty: number;
  sc: number;
  rot: number;
  sway: number;
  spin: number;
  throwDelay: number;
  fallDelay: number;
};

const PETAL_COUNT = 96;

const PETALS: Petal[] = (() => {
  const list = Array.from({ length: PETAL_COUNT }, (_, i) => ({
    src: BLOOMS[i % BLOOMS.length],
    size: 105 + rand(i + 7) * 140,
    tx: (rand(i + 21) - 0.5) * 130,
    ty: -68 + rand(i + 41) * 104,
    sc: 0.6 + rand(i + 71) * 0.8,
    rot: (rand(i + 91) - 0.5) * 200,
    sway: (rand(i + 111) - 0.5) * 170,
    spin: 60 + rand(i + 131) * 320,
    throwDelay: rand(i + 151) * 0.5,
    fallDelay: 0,
  }));
  // Topmost petals begin their descent first.
  [...list]
    .map((p, i) => ({ i, ty: p.ty }))
    .sort((a, b) => a.ty - b.ty)
    .forEach((entry, rank) => {
      list[entry.i].fallDelay = rank * 0.026 + rand(entry.i + 171) * 0.12;
    });
  return list;
})();

const FALL_TOTAL_MS = (PETAL_COUNT * 0.026 + 0.12 + 2.9) * 1000;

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
 * Gallery data
 * ------------------------------------------------------------------ */

const GALLERY = [
  {
    src: photo1,
    alt: "Watercolour of two people walking hand in hand through falling petals",
    caption: "every ordinary walk",
    note: "You make the long way home the best part of the day.",
  },
  {
    src: photo2,
    alt: "Watercolour of two teacups beside a jug of peonies at golden hour",
    caption: "every quiet morning",
    note: "Two cups, no rush, your voice still half asleep.",
  },
  {
    src: photo3,
    alt: "Watercolour of two people watching a starry sky over a field of wildflowers",
    caption: "every late night sky",
    note: "We keep finding stars in the most ordinary places.",
  },
  {
    src: photo4,
    alt: "Watercolour of a couple sharing an umbrella in soft rain",
    caption: "every sudden rain",
    note: "Even the storms feel gentle when you're under the same umbrella.",
  },
  {
    src: photo5,
    alt: "Watercolour of two hands intertwined with tiny wildflowers",
    caption: "every held hand",
    note: "Little flowers grow wherever your fingers meet mine.",
  },
  {
    src: photo6,
    alt: "Watercolour of a couple dancing slowly in a sunlit room with peonies",
    caption: "every slow dance",
    note: "No music needed — just the kitchen light and you.",
  },
];

/* ------------------------------------------------------------------ *
 * Experience
 * ------------------------------------------------------------------ */

type Sprinkle = { id: number; x: number; y: number; src: string; dx: number; rot: number };

function BouquetExperience() {
  const [stage, setStage] = useState<Stage>("keypad");
  const [gateClosed, setGateClosed] = useState(false);
  const [entered, setEntered] = useState("");
  const [error, setError] = useState(false);
  const [giftOpening, setGiftOpening] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [sprinkles, setSprinkles] = useState<Sprinkle[]>([]);
  const sprinkleId = useRef(0);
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
    // Act I — the gate slides in from far left and far right
    setStage("gate");
    setGateClosed(false);
    later(() => setGateClosed(true), 60);
    // Act II — it slides back out, revealing the gift
    later(() => {
      setStage("part");
      setGateClosed(false);
    }, 3200);
    // Act III — the gift opens
    later(() => setGiftOpening(true), 5600);
    // Act IV — petals are thrown up…
    later(() => setStage("burst"), 6100);
    // …then rain down, topmost first
    later(() => setStage("fall"), 7800);
    // Act V — the gallery
    later(() => setStage("gallery"), 7800 + FALL_TOTAL_MS * 0.6);
  }, [clearTimers, later]);

  useEffect(() => clearTimers, [clearTimers]);

  useEffect(() => {
    if (lightbox === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowRight") setLightbox((v) => ((v ?? 0) + 1) % GALLERY.length);
      if (e.key === "ArrowLeft")
        setLightbox((v) => ((v ?? 0) - 1 + GALLERY.length) % GALLERY.length);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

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
    setGateClosed(false);
    setLightbox(null);
    setSprinkles([]);
    setStage("keypad");
  };

  /** Tap anywhere in the gallery to release a few petals. */
  const dropPetals = (e: React.MouseEvent) => {
    const x = e.clientX;
    const y = e.clientY;
    const made = Array.from({ length: 5 }, (_, k) => {
      const id = ++sprinkleId.current;
      return {
        id,
        x,
        y,
        src: BLOOMS[(id + k) % BLOOMS.length],
        dx: (rand(id * 3 + k) - 0.5) * 220,
        rot: (rand(id * 7 + k) - 0.5) * 300,
      };
    });
    setSprinkles((s) => [...s, ...made]);
    const ids = made.map((m) => m.id);
    later(() => setSprinkles((s) => s.filter((p) => !ids.includes(p.id))), 3200);
  };

  const corners = [
    { src: peony, style: { top: "-7%", left: "-9%" }, tilt: -12, size: 230 },
    { src: iris, style: { top: "-9%", right: "-10%" }, tilt: 14, size: 210 },
    { src: roseBlush, style: { bottom: "-8%", left: "-8%" }, tilt: 9, size: 240 },
    { src: dahlia, style: { bottom: "-10%", right: "-9%" }, tilt: -8, size: 250 },
    { src: hydrangea, style: { top: "32%", left: "-15%" }, tilt: 6, size: 240 },
    { src: lily, style: { top: "26%", right: "-15%" }, tilt: -18, size: 230 },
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
            <p className="text-ink font-display mt-3 text-5xl leading-none font-light tracking-wide sm:text-6xl">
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

      {/* ---------- Acts I & II — the sliding flower gate ---------- */}
      {gateActive && (
        <>
          <GatePanel side="left" closed={gateClosed} />
          <GatePanel side="right" closed={gateClosed} />
          <div className="bg-veil pointer-events-none absolute inset-0 z-[5]" />
        </>
      )}

      {/* ---------- Act IV — petals thrown, then raining down ---------- */}
      {(stage === "burst" || stage === "fall") && <PetalRain falling={stage === "fall"} />}

      {/* ---------- Act V — the gallery ---------- */}
      {stage === "gallery" && (
        <div
          className="absolute inset-0 z-30 overflow-y-auto px-5 py-10 sm:px-8 sm:py-14"
          onClick={dropPetals}
        >
          <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
            <h2
              className="animate-gallery-in text-ink font-display text-[2rem] leading-[1.1] font-light sm:text-5xl lg:text-6xl"
              style={cssVars({ "--in-delay": "0.05s" })}
            >
              Every petal that fell
              <span className="block italic">was a thing I love about you.</span>
            </h2>
            <p
              className="animate-gallery-in text-ink-soft font-body mt-4 text-[0.68rem] tracking-[0.3em] uppercase"
              style={cssVars({ "--in-delay": "0.2s" })}
            >
              tap anywhere — the petals keep falling
            </p>

            <div className="mt-9 grid w-full grid-cols-2 gap-4 sm:mt-12 sm:grid-cols-3 sm:gap-6">
              {GALLERY.map((g, i) => (
                <figure
                  key={i}
                  className="animate-gallery-in bg-paper/80 ring-hairline/60 shadow-soft group hover:shadow-lift rounded-[1.4rem] p-2.5 ring-1 backdrop-blur-sm transition-all duration-500 hover:-translate-y-1.5 sm:rounded-[1.6rem] sm:p-3"
                  style={cssVars({ "--in-delay": `${0.3 + i * 0.12}s` })}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLightbox(i);
                    }}
                    className="focus-visible:ring-blush-deep/50 block w-full cursor-pointer overflow-hidden rounded-[1.1rem] focus-visible:ring-2 focus-visible:outline-none"
                    aria-label={`Open ${g.caption}`}
                  >
                    <img
                      src={g.src}
                      alt={g.alt}
                      loading="lazy"
                      width={1024}
                      height={1280}
                      className="h-40 w-full object-cover transition-transform duration-[1200ms] group-hover:scale-[1.06] sm:h-60 lg:h-72"
                    />
                  </button>
                  <figcaption className="text-ink-soft font-display mt-2.5 text-base italic sm:text-lg">
                    {g.caption}
                  </figcaption>
                </figure>
              ))}
            </div>

            {/* ---------- The letter ---------- */}
            <article
              className="animate-gallery-in bg-paper/85 ring-hairline/60 shadow-soft relative mt-12 w-full max-w-2xl rounded-[1.8rem] px-6 py-9 text-left ring-1 backdrop-blur-sm sm:mt-16 sm:px-12 sm:py-14"
              style={cssVars({ "--in-delay": "1.05s" })}
            >
              <p className="text-blush-deep font-body text-center text-[0.6rem] tracking-[0.4em] uppercase">
                a letter, in petals
              </p>
              <div className="bg-hairline mx-auto my-6 h-px w-16" />
              <p className="text-ink font-display text-[1.35rem] leading-[1.75] font-light sm:text-[1.6rem]">
                <span className="text-rose-ink float-left mt-1 mr-3 text-[3.4rem] leading-[0.8] font-light">
                  J
                </span>
                on — some words are easier to say in flowers, so I planted a whole garden of them
                here: a gate that only opens for you, a gift I have been quietly keeping, and a sky
                that rains petals whenever you are near.
              </p>
              <p className="text-ink-soft font-body mt-6 text-[0.95rem] leading-[1.9]">
                Thank you for the ordinary days — the slow mornings, the sudden rain, the kitchen
                dancing. I would choose every one of them again, in every colour, in every season.
              </p>
              <div className="mt-8 flex items-center gap-4">
                <div className="bg-hairline h-px flex-1" />
                <p className="text-ink font-display text-2xl italic sm:text-3xl">
                  from Zoey, with love
                </p>
              </div>
            </article>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                reset();
              }}
              className="animate-gallery-in border-blush-deep/50 text-rose-ink hover:bg-blush/50 focus-visible:ring-blush-deep/50 font-body mt-10 mb-4 rounded-full border px-8 py-3 text-[0.7rem] tracking-[0.28em] uppercase transition-all duration-500 focus-visible:ring-2 focus-visible:outline-none active:scale-[0.97]"
              style={cssVars({ "--in-delay": "1.2s" })}
            >
              Again
            </button>
          </div>

          {/* petals released on tap */}
          <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
            {sprinkles.map((p) => (
              <img
                key={p.id}
                src={p.src}
                alt=""
                aria-hidden="true"
                width={816}
                height={816}
                className="animate-petal-fall absolute h-24 w-24 max-w-none object-contain"
                style={cssVars({
                  left: `${p.x - 48}px`,
                  top: `${p.y - 48}px`,
                  "--tx": "0px",
                  "--ty": "0px",
                  "--sc": 0.8,
                  "--rot": "0deg",
                  "--sway": `${p.dx}px`,
                  "--spin": `${p.rot}deg`,
                })}
              />
            ))}
          </div>
        </div>
      )}

      {/* ---------- Lightbox ---------- */}
      {lightbox !== null && (
        <div
          className="bg-ink/55 fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(null)}
        >
          <figure
            className="bg-paper shadow-lift animate-gallery-in relative w-full max-w-lg rounded-[1.6rem] p-3 sm:p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={GALLERY[lightbox].src}
              alt={GALLERY[lightbox].alt}
              width={1024}
              height={1280}
              className="max-h-[62dvh] w-full rounded-[1.2rem] object-cover"
            />
            <figcaption className="px-2 pt-4 pb-2 text-center">
              <p className="text-ink font-display text-2xl italic">{GALLERY[lightbox].caption}</p>
              <p className="text-ink-soft font-body mt-2 text-sm leading-relaxed">
                {GALLERY[lightbox].note}
              </p>
            </figcaption>
            <div className="flex items-center justify-between px-2 pb-1">
              <button
                type="button"
                onClick={() =>
                  setLightbox((v) => ((v ?? 0) - 1 + GALLERY.length) % GALLERY.length)
                }
                className="text-ink-soft hover:text-rose-ink font-display px-3 py-2 text-lg transition-colors"
                aria-label="Previous photo"
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="text-ink-soft hover:text-rose-ink font-body text-[0.65rem] tracking-[0.3em] uppercase transition-colors"
              >
                close
              </button>
              <button
                type="button"
                onClick={() => setLightbox((v) => ((v ?? 0) + 1) % GALLERY.length)}
                className="text-ink-soft hover:text-rose-ink font-display px-3 py-2 text-lg transition-colors"
                aria-label="Next photo"
              >
                →
              </button>
            </div>
          </figure>
        </div>
      )}
    </main>
  );
}
