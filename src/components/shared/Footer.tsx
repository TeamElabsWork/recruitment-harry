import { NAV_ITEMS, SECTION_IDS, SITE } from "@/config/site";
import { ElabsLogo } from "./ElabsLogo";
import { NightSky } from "./NightSky";
import { InkWrite } from "./InkWrite";

export function Footer() {
  const socials = SITE.socials.filter((s) => s.href);
  return (
    <footer className="relative overflow-hidden border-t border-gold/15 bg-[#04070a] px-6 pb-10 pt-24 sm:px-12">
      <NightSky />
      <div className="relative mx-auto mb-20 max-w-[1400px]">
        <p className="t-eyebrow text-gold/80">The candle stays lit</p>
        <InkWrite as="p" text="Until the next chapter." className="t-monument text-gilded mt-4 block max-w-[62%] text-[clamp(2.2rem,5.2vw,4.8rem)] leading-[1.02] max-md:max-w-none" step={0.05} />
      </div>
      <div className="relative mx-auto grid max-w-[1400px] gap-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <ElabsLogo variant="full" className="h-28 w-auto drop-shadow-[0_0_24px_rgba(247,148,29,0.25)]" title="E Labs" />
          <p className="t-editorial mt-6 max-w-sm text-2xl italic text-parchment/80">{SITE.tagline}</p>
          <p className="t-narrative mt-3 max-w-sm text-base text-parchment/55">{SITE.secondaryTagline}</p>
        </div>
        <nav aria-label="Footer">
          <p className="t-eyebrow mb-5 text-gold/80">The Chamber</p>
          <ul className="space-y-3">
            {[...NAV_ITEMS, { id: "recruitment", label: "Apply Now", href: `#${SECTION_IDS.recruitment}` }].map((n) => (
              <li key={n.id}>
                <a href={n.href} className="ink-link t-ui text-sm text-parchment/70 hover:text-ivory">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div>
          <p className="t-eyebrow mb-5 text-gold/80">Correspondence</p>
          <a href={`mailto:${SITE.contactEmail.value}`} className="ink-link t-ui text-sm text-parchment/70 hover:text-ivory">
            {SITE.contactEmail.value}
          </a>
          {SITE.contactEmail.placeholder && <p className="t-ui mt-2 text-[0.7rem] text-gold-bright">Placeholder address: set the real one in src/config/site.ts</p>}
          {socials.length > 0 && (
            <ul className="mt-6 flex gap-6">
              {socials.map((s) => (
                <li key={s.label}>
                  <a href={s.href} className="ink-link t-ui text-sm text-parchment/70 hover:text-ivory" rel="noopener noreferrer" target="_blank">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="relative mx-auto mt-16 flex max-w-[1400px] flex-col justify-between gap-3 border-t border-gold/10 pt-6 sm:flex-row">
        <p className="t-ui text-xs text-parchment/60">E Labs, a student-led technical society.</p>
        <p className="t-ui text-xs text-parchment/60">Original artwork, crests and sound. Inspired by, not affiliated with, any film or franchise.</p>
      </div>
    </footer>
  );
}
