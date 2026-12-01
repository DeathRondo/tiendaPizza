"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

/**
 * Navegación fija de categorías. Resalta la categoría visible en pantalla
 * (scroll spy) y desplaza la fila de botones para mantenerla a la vista.
 */
export function CategoryNav({ categories }: { categories: { slug: string; name: string }[] }) {
  const [active, setActive] = useState(categories[0]?.slug);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const sections = categories
      .map((category) => document.getElementById(category.slug))
      .filter((section): section is HTMLElement => section !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      // Una franja en la parte superior de la pantalla, debajo del encabezado.
      { rootMargin: "-140px 0px -60% 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [categories]);

  useEffect(() => {
    const link = listRef.current?.querySelector<HTMLElement>(`[data-slug="${active}"]`);
    link?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active]);

  return (
    <nav
      aria-label="Categorías del menú"
      className="sticky top-16 z-20 -mx-4 border-b border-stone-200/70 bg-cream/90 px-4 backdrop-blur-md"
    >
      <ul
        ref={listRef}
        className="flex gap-2 overflow-x-auto py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categories.map((category) => (
          <li key={category.slug}>
            <a
              href={`#${category.slug}`}
              data-slug={category.slug}
              onClick={() => setActive(category.slug)}
              aria-current={active === category.slug ? "true" : undefined}
              className={cn(
                "block rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors",
                active === category.slug
                  ? "bg-stone-900 text-white"
                  : "bg-white text-stone-700 ring-1 ring-stone-200 hover:bg-stone-50",
              )}
            >
              {category.name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
