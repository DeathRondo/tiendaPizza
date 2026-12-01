import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Link from "next/link";

import type { StoreSettingsData } from "@/lib/data/store";

/** Deja solo los dígitos de un teléfono, para enlaces tel: y wa.me */
const digitsOnly = (value: string) => value.replace(/\D/g, "");

export function SiteFooter({ settings }: { settings: StoreSettingsData }) {
  const contact = [
    settings.address && { icon: MapPin, label: settings.address },
    settings.openingHours && { icon: Clock, label: settings.openingHours },
    settings.phone && {
      icon: Phone,
      label: settings.phone,
      href: `tel:${settings.phone.replace(/[^\d+]/g, "")}`,
    },
    settings.whatsapp && {
      icon: MessageCircle,
      label: "Escríbenos por WhatsApp",
      href: `https://wa.me/${digitsOnly(settings.whatsapp)}`,
    },
    settings.email && { icon: Mail, label: settings.email, href: `mailto:${settings.email}` },
  ].filter(Boolean) as { icon: typeof MapPin; label: string; href?: string }[];

  return (
    <footer className="mt-24 bg-stone-950 text-stone-300">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-14 pb-32 md:grid-cols-[1.2fr_1fr] lg:pb-14">
        <div>
          <p className="flex items-center gap-2 font-display text-2xl font-bold text-white">
            <span aria-hidden>🍕</span> {settings.storeName}
          </p>
          {settings.tagline && <p className="mt-3 max-w-sm text-stone-400">{settings.tagline}</p>}
          <Link
            href="/admin"
            className="mt-6 inline-block text-xs text-stone-500 transition-colors hover:text-stone-300"
          >
            Acceso para el equipo
          </Link>
        </div>
        {contact.length > 0 && (
          <ul className="space-y-3 text-sm">
            {contact.map(({ icon: Icon, label, href }) => (
              <li key={label} className="flex items-start gap-3">
                <Icon className="mt-0.5 size-4 shrink-0 text-brand-400" aria-hidden />
                {href ? (
                  <a
                    href={href}
                    className="transition-colors hover:text-white"
                    {...(href.startsWith("http") && { target: "_blank", rel: "noreferrer" })}
                  >
                    {label}
                  </a>
                ) : (
                  <span>{label}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </footer>
  );
}
