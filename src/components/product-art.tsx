import type { ReactNode } from "react";

import type { ProductArtData } from "@/lib/cart";
import { cn } from "@/lib/utils";

/**
 * Imagen de un producto. Si el producto tiene foto (`imageUrl`) se muestra la
 * foto; si no, se dibuja una ilustración:
 * - Pizzas: un SVG generado a partir de sus ingredientes (siempre igual para
 *   el mismo producto, gracias a un generador pseudoaleatorio con semilla).
 * - Otros productos: un emoji según el nombre o la categoría.
 */
export function ProductArt({ art, className }: { art: ProductArtData; className?: string }) {
  if (art.imageUrl) {
    return (
      <div className={cn("overflow-hidden rounded-full bg-stone-100", className)}>
        {/* Las fotos pueden venir de cualquier dominio (las carga el admin), por eso usamos <img>. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={art.imageUrl} alt={art.name} loading="lazy" className="size-full object-cover" />
      </div>
    );
  }

  const isPizza = art.isCustomizable || art.toppings.length > 0;
  return isPizza ? (
    <PizzaArt seed={art.name} toppings={art.toppings} label={art.name} className={className} />
  ) : (
    <FoodArt name={art.name} categorySlug={art.categorySlug} className={className} />
  );
}

// ─── Emoji para productos que no son pizza ─────────────────────────────────

const EMOJI_RULES: [RegExp, string][] = [
  [/cola|refresco|gaseosa|soda/i, "🥤"],
  [/limonada|lim[oó]n/i, "🍋"],
  [/agua/i, "💧"],
  [/cerveza/i, "🍺"],
  [/jugo|zumo/i, "🧃"],
  [/caf[eé]/i, "☕"],
  [/brownie|chocolate/i, "🍫"],
  [/helado/i, "🍨"],
  [/tiramis[uú]|pastel|torta|cheesecake|flan/i, "🍰"],
  [/galleta/i, "🍪"],
  [/pan\b|pan de|baguette/i, "🥖"],
  [/palitos|queso|mozzarella/i, "🧀"],
  [/alitas|pollo/i, "🍗"],
  [/ensalada/i, "🥗"],
  [/papas|fritas/i, "🍟"],
];

const CATEGORY_EMOJI: Record<string, string> = {
  bebidas: "🥤",
  postres: "🍰",
  entradas: "🥖",
};

function pickEmoji(name: string, categorySlug: string) {
  return (
    EMOJI_RULES.find(([pattern]) => pattern.test(name))?.[1] ?? CATEGORY_EMOJI[categorySlug] ?? "🍽️"
  );
}

function FoodArt({
  name,
  categorySlug,
  className,
}: {
  name: string;
  categorySlug: string;
  className?: string;
}) {
  return (
    <div
      role="img"
      aria-label={name}
      className={cn(
        "@container flex items-center justify-center rounded-full bg-gradient-to-br from-cheese-100 via-white to-brand-100 shadow-inner",
        className,
      )}
    >
      <span className="text-[46cqw] leading-none drop-shadow-sm" aria-hidden>
        {pickEmoji(name, categorySlug)}
      </span>
    </div>
  );
}

// ─── Pizza generada ─────────────────────────────────────────────────────────

/** Hash FNV-1a: convierte un texto en un número (semilla). */
function hashString(text: string) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Generador pseudoaleatorio con semilla (mulberry32). */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Redondea a un decimal. Las funciones trigonométricas pueden diferir en el
 * último decimal entre Node.js y el navegador; redondear evita diferencias
 * entre el HTML del servidor y el render del cliente (errores de hidratación).
 */
const round1 = (value: number) => Math.round(value * 10) / 10;

type ToppingKind =
  | "pepperoni"
  | "salami"
  | "ham"
  | "bacon"
  | "chicken"
  | "beef"
  | "mushroom"
  | "pepper"
  | "onion"
  | "olive"
  | "tomato"
  | "jalapeno"
  | "corn"
  | "pineapple"
  | "basil"
  | "arugula"
  | "parmesan"
  | "bluecheese"
  | "cheddar"
  | "mozzarella"
  | "oregano"
  | "generic";

const TOPPING_RULES: [RegExp, ToppingKind][] = [
  [/pepperoni/i, "pepperoni"],
  [/salami|chorizo|salchich/i, "salami"],
  [/jam[oó]n|prosciutto/i, "ham"],
  [/tocino|bacon|panceta|tocineta/i, "bacon"],
  [/pollo|chicken/i, "chicken"],
  [/carne|res\b|beef/i, "beef"],
  [/champi|hongo|seta/i, "mushroom"],
  [/pimient|morr[oó]n/i, "pepper"],
  [/cebolla/i, "onion"],
  [/aceituna|oliva/i, "olive"],
  [/tomate/i, "tomato"],
  [/jalape|aj[ií]\b/i, "jalapeno"],
  [/ma[ií]z|elote|choclo/i, "corn"],
  [/pi[ñn]a/i, "pineapple"],
  [/albahaca/i, "basil"],
  [/r[uú]cula|espinaca/i, "arugula"],
  [/parmesano/i, "parmesan"],
  [/azul|gorgonzola|roquefort/i, "bluecheese"],
  [/cheddar/i, "cheddar"],
  [/mozzarella|queso/i, "mozzarella"],
  [/or[eé]gano/i, "oregano"],
];

/** Cantidad de piezas por ingrediente y si son "grandes" (necesitan espacio). */
const TOPPING_LAYOUT: Record<ToppingKind, { count: number; large: boolean }> = {
  pepperoni: { count: 10, large: true },
  salami: { count: 9, large: true },
  ham: { count: 9, large: true },
  bacon: { count: 8, large: true },
  chicken: { count: 9, large: true },
  beef: { count: 12, large: false },
  mushroom: { count: 8, large: true },
  pepper: { count: 9, large: true },
  onion: { count: 8, large: false },
  olive: { count: 9, large: false },
  tomato: { count: 7, large: true },
  jalapeno: { count: 8, large: false },
  corn: { count: 16, large: false },
  pineapple: { count: 9, large: true },
  basil: { count: 6, large: false },
  arugula: { count: 9, large: false },
  parmesan: { count: 12, large: false },
  bluecheese: { count: 10, large: false },
  cheddar: { count: 7, large: false },
  mozzarella: { count: 6, large: false },
  oregano: { count: 26, large: false },
  generic: { count: 8, large: false },
};

/** Orden de dibujo: primero lo que va "abajo" (quesos) y al final las hierbas. */
const DRAW_ORDER: ToppingKind[] = [
  "mozzarella",
  "cheddar",
  "bluecheese",
  "beef",
  "chicken",
  "ham",
  "bacon",
  "pepperoni",
  "salami",
  "pineapple",
  "mushroom",
  "tomato",
  "pepper",
  "onion",
  "jalapeno",
  "olive",
  "corn",
  "generic",
  "parmesan",
  "arugula",
  "basil",
  "oregano",
];

function Topping({ kind, color }: { kind: ToppingKind; color: string }): ReactNode {
  switch (kind) {
    case "pepperoni":
      return (
        <>
          <circle r={9} fill="#b5301c" stroke="#8f2313" strokeWidth={1.2} />
          <circle cx={-3} cy={-2} r={1.4} fill="#8f2313" />
          <circle cx={3} cy={2.5} r={1.2} fill="#8f2313" />
          <circle cx={2} cy={-4.5} r={1} fill="#8f2313" />
        </>
      );
    case "salami":
      return (
        <>
          <circle r={8.5} fill="#9e3b3b" stroke="#7d2b2b" strokeWidth={1} />
          <circle cx={-2.5} cy={-2} r={1.3} fill="#f1cfc4" />
          <circle cx={3} cy={1} r={1.1} fill="#f1cfc4" />
          <circle cx={-1} cy={3.5} r={1} fill="#f1cfc4" />
        </>
      );
    case "ham":
      return (
        <rect x={-6.5} y={-5.5} width={13} height={11} rx={2.5} fill="#f2a29a" stroke="#d97b73" />
      );
    case "bacon":
      return (
        <>
          <path d="M-9-2q3-3 6 0t6 0 6 0v4q-3 3-6 0t-6 0-6 0z" fill="#a4442b" />
          <path d="M-8 .5q3-2 6 0t6 0 5 0" stroke="#e7a58f" strokeWidth={1.2} fill="none" />
        </>
      );
    case "chicken":
      return (
        <path
          d="M-7-1q1-6 7-5 7 1 6 6-1 5-7 4-6 0-6-5z"
          fill="#e8c79c"
          stroke="#c39a66"
          strokeWidth={1}
        />
      );
    case "beef":
      return (
        <>
          <circle cx={-2} cy={0} r={2.6} fill="#6b3a26" />
          <circle cx={2} cy={-1.5} r={2.2} fill="#7a4430" />
          <circle cx={1} cy={2.2} r={2} fill="#5e3220" />
        </>
      );
    case "mushroom":
      return (
        <>
          <path d="M-7 0a7 6 0 0 1 14 0z" fill="#ead9c0" stroke="#a88a68" />
          <rect x={-2.2} y={0} width={4.4} height={6} rx={1.5} fill="#ead9c0" stroke="#a88a68" />
        </>
      );
    case "pepper":
      return (
        <path
          d="M-7 3a8 8 0 0 1 14 0"
          fill="none"
          stroke="#3f8f3a"
          strokeWidth={3}
          strokeLinecap="round"
        />
      );
    case "onion":
      return (
        <>
          <path
            d="M-7 2a7.5 7.5 0 0 1 14-1"
            fill="none"
            stroke="#9d4f8e"
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <path
            d="M-4 2.5a4.5 4.5 0 0 1 8-1"
            fill="none"
            stroke="#c48ab8"
            strokeWidth={1.2}
            strokeLinecap="round"
          />
        </>
      );
    case "olive":
      return <circle r={4.6} fill="none" stroke="#2b2a28" strokeWidth={3} />;
    case "tomato":
      return (
        <>
          <circle r={7.5} fill="#e2412b" />
          <circle r={5} fill="#f2836a" />
          <circle cx={-1.8} cy={-1} r={1} fill="#fbe0a8" />
          <circle cx={1.8} cy={-0.6} r={1} fill="#fbe0a8" />
          <circle cx={0} cy={2} r={1} fill="#fbe0a8" />
        </>
      );
    case "jalapeno":
      return (
        <>
          <circle r={5.5} fill="#4f9a45" stroke="#2f6e2a" strokeWidth={1.4} />
          <circle r={2.6} fill="#cfe8a8" />
          <circle cx={0.8} cy={-0.5} r={0.7} fill="#f6f3d0" />
        </>
      );
    case "corn":
      return (
        <rect
          x={-2.4}
          y={-2.6}
          width={4.8}
          height={5.2}
          rx={1.8}
          fill="#f5c842"
          stroke="#d9a520"
          strokeWidth={0.6}
        />
      );
    case "pineapple":
      return <path d="M-5-4h10l-2 8h-6z" fill="#f7d65a" stroke="#ddb233" />;
    case "basil":
      return (
        <>
          <path d="M0-8q7 4 0 16-7-12 0-16z" fill="#3c8c3c" />
          <path d="M0-6v12" stroke="#2c6b2c" strokeWidth={0.8} />
        </>
      );
    case "arugula":
      return (
        <path d="M0-9l3 3-1 2 3 2-2 2 2 3-5 3-5-3 2-3-2-2 3-2-1-2z" fill="#4c9a39" />
      );
    case "parmesan":
      return (
        <rect
          x={-4}
          y={-1.4}
          width={8}
          height={2.8}
          rx={1}
          fill="#f7f1dd"
          stroke="#e2d6b0"
          strokeWidth={0.6}
        />
      );
    case "bluecheese":
      return (
        <>
          <circle r={3.4} fill="#e6ebee" />
          <circle cx={1} cy={-0.5} r={0.9} fill="#5f7f99" />
        </>
      );
    case "cheddar":
      return <path d="M-6-3q6-5 12 0 2 5-4 7-7 1-8-7z" fill="#f2a43a" opacity={0.85} />;
    case "mozzarella":
      return <ellipse rx={8} ry={6} fill="#fff3d1" opacity={0.9} />;
    case "oregano":
      return <rect x={-0.9} y={-0.5} width={1.8} height={1} fill="#5c7a2e" />;
    default:
      return <circle r={4.5} fill={color} stroke="#00000022" />;
  }
}

/** Contorno ondulado del queso derretido. */
function cheesePath(random: () => number) {
  const points = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2;
    const radius = 71 + random() * 6;
    return [100 + Math.cos(angle) * radius, 100 + Math.sin(angle) * radius];
  });
  const mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(points[0], points[1]);
  let d = `M${start[0].toFixed(1)} ${start[1].toFixed(1)}`;
  for (let i = 1; i <= points.length; i++) {
    const control = points[i % points.length];
    const end = mid(control, points[(i + 1) % points.length]);
    d += `Q${control[0].toFixed(1)} ${control[1].toFixed(1)} ${end[0].toFixed(1)} ${end[1].toFixed(1)}`;
  }
  return `${d}Z`;
}

/** Estilo del borde según la masa elegida. */
export function crustStyleFromName(name: string | null | undefined): "regular" | "thin" | "stuffed" {
  if (!name) return "regular";
  if (/queso|relleno/i.test(name)) return "stuffed";
  if (/delgad|fina|crujiente/i.test(name)) return "thin";
  return "regular";
}

export function PizzaArt({
  seed,
  toppings,
  label,
  crust = "regular",
  className,
}: {
  seed: string;
  toppings: string[];
  label?: string;
  crust?: "regular" | "thin" | "stuffed";
  className?: string;
}) {
  // La base (borde, queso) usa siempre la misma secuencia; cada ingrediente usa
  // la suya propia, así agregar o quitar uno no mueve a los demás.
  const random = createRandom(hashString(seed));
  const crustSpots = Array.from({ length: 14 }, () => {
    const angle = random() * Math.PI * 2;
    const radius = 87 + random() * 4;
    return {
      cx: round1(100 + Math.cos(angle) * radius),
      cy: round1(100 + Math.sin(angle) * radius),
      r: round1(1.2 + random() * 1.4),
    };
  });
  const cheese = cheesePath(random);
  const highlights = Array.from({ length: 6 }, () => {
    const angle = random() * Math.PI * 2;
    const radius = random() * 50;
    return {
      cx: round1(100 + Math.cos(angle) * radius),
      cy: round1(100 + Math.sin(angle) * radius),
      rx: round1(7 + random() * 8),
      ry: round1(4 + random() * 5),
      rotation: Math.round(random() * 180),
    };
  });

  const hasBbq = toppings.some((name) => /bbq|barbacoa/i.test(name));
  const sauceColor = hasBbq ? "#7b3a1d" : "#d6402a";

  // Ingredientes visibles (las salsas solo cambian el color de la base).
  const kinds: { kind: ToppingKind; color: string }[] = [];
  for (const name of toppings) {
    if (/salsa/i.test(name)) continue;
    const kind = TOPPING_RULES.find(([pattern]) => pattern.test(name))?.[1] ?? "generic";
    if (!kinds.some((entry) => entry.kind === kind) || kind === "generic") {
      kinds.push({ kind, color: `hsl(${hashString(name) % 360} 55% 50%)` });
    }
  }
  kinds.sort((a, b) => DRAW_ORDER.indexOf(a.kind) - DRAW_ORDER.indexOf(b.kind));

  // Con muchos ingredientes, ponemos menos piezas de cada uno.
  const largeKinds = kinds.filter((entry) => TOPPING_LAYOUT[entry.kind].large).length;
  const density = Math.min(1, 2.6 / Math.max(largeKinds, 1));

  const placedLarge: [number, number][] = [];
  const pieces: { kind: ToppingKind; color: string; x: number; y: number; rotation: number }[] =
    [];

  for (const { kind, color } of kinds) {
    const layout = TOPPING_LAYOUT[kind];
    const count = layout.large ? Math.max(4, Math.round(layout.count * density)) : layout.count;
    const kindRandom = createRandom(hashString(`${seed}:${kind}:${color}`));

    for (let n = 0; n < count; n++) {
      let x = 100;
      let y = 100;
      for (let attempt = 0; attempt < 14; attempt++) {
        const radius = 64 * Math.sqrt(kindRandom());
        const angle = kindRandom() * Math.PI * 2;
        x = round1(100 + Math.cos(angle) * radius);
        y = round1(100 + Math.sin(angle) * radius);
        const tooClose =
          layout.large &&
          placedLarge.some(([px, py]) => (px - x) ** 2 + (py - y) ** 2 < 15 * 15);
        if (!tooClose) break;
      }
      if (layout.large) placedLarge.push([x, y]);
      pieces.push({ kind, color, x, y, rotation: Math.round(kindRandom() * 360) });
    }
  }

  return (
    <svg
      viewBox="0 0 200 200"
      role="img"
      aria-label={label ? `Ilustración de la pizza ${label}` : "Ilustración de pizza"}
      className={cn("select-none", className)}
    >
      <circle cx={100} cy={104} r={95} fill="#3f0f08" opacity={0.12} />
      <circle cx={100} cy={100} r={94} fill="#d4934a" />
      <circle cx={100} cy={100} r={89} fill="#e8b062" />
      {crustSpots.map((spot, i) => (
        <circle key={i} {...spot} fill="#c07c3a" opacity={0.55} />
      ))}
      {crust === "stuffed" && (
        <circle cx={100} cy={100} r={86} fill="none" stroke="#fbd567" strokeWidth={5} />
      )}
      <circle cx={100} cy={100} r={crust === "thin" ? 86 : 80} fill={sauceColor} />
      <path d={cheese} fill="#f8d374" />
      {highlights.map(({ rotation, ...ellipse }, i) => (
        <ellipse
          key={i}
          {...ellipse}
          fill="#fde7a4"
          opacity={0.8}
          transform={`rotate(${rotation} ${ellipse.cx} ${ellipse.cy})`}
        />
      ))}
      {pieces.map((piece, i) => (
        <g
          key={i}
          transform={`translate(${piece.x.toFixed(1)} ${piece.y.toFixed(1)}) rotate(${piece.rotation})`}
        >
          <Topping kind={piece.kind} color={piece.color} />
        </g>
      ))}
      <g stroke="#7a4a1f" strokeWidth={1} opacity={0.18}>
        <line x1={100} y1={12} x2={100} y2={188} />
        <line x1={12} y1={100} x2={188} y2={100} />
        <line x1={37.8} y1={37.8} x2={162.2} y2={162.2} />
        <line x1={162.2} y1={37.8} x2={37.8} y2={162.2} />
      </g>
    </svg>
  );
}
