"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { availableAt, districtCounts, filterLibraries, isSlotLive, sessionSlots, sortByAvailability } from "@/lib/library";
import { hkDayLabel, hkTime } from "@/lib/datetime";
import { copyFor } from "@/lib/i18n";
import { DISTRICTS } from "@/lib/library";
import type { Lang, LibraryFeed } from "@/lib/types";
import { FlipClock } from "./FlipClock";
import {
  BookmarkIcon,
  ClockIcon,
  CloseIcon,
  CompassIcon,
  GridIcon,
  HelpIcon,
  LibraryMark,
  MonitorIcon,
  RefreshIcon,
  SearchIcon,
  SeatIcon,
  StarIcon,
} from "./Icons";
import { LibraryCard } from "./LibraryCard";
import { Spotlight } from "./Spotlight";

const FAV_KEY = "librarypulse:favourites";
const STAMP_KEY = "librarypulse:stamps";
const REFRESH_INTERVAL_MS = 180_000;

type StampRecord = Record<string, { count: number; last: string }>;

function readFavourites(): string[] {
  try {
    const raw = window.localStorage.getItem(FAV_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

function readStamps(): StampRecord {
  try {
    const raw = window.localStorage.getItem(STAMP_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    return parsed && typeof parsed === "object" ? (parsed as StampRecord) : {};
  } catch {
    return {};
  }
}

export function LibraryPulseApp({ initialFeed }: { initialFeed: LibraryFeed | null }) {
  const [lang, setLang] = useState<Lang>("zh-HK");
  const [feed, setFeed] = useState<LibraryFeed | null>(initialFeed);
  const [loading, setLoading] = useState(!initialFeed);
  const [error, setError] = useState<string | null>(null);

  const [now, setNow] = useState<number | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [openOnly, setOpenOnly] = useState(false);
  const [seatsOnly, setSeatsOnly] = useState(false);
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [favourites, setFavourites] = useState<string[]>([]);
  const [stamps, setStamps] = useState<StampRecord>({});
  const [slotKey, setSlotKey] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  const searchRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  const copy = copyFor(lang);
  const libraries = useMemo(() => feed?.libraries ?? [], [feed]);

  useEffect(() => {
    setFavourites(readFavourites());
    setStamps(readStamps());
    setNow(Date.now());
    setHydrated(true);
    const timer = window.setInterval(() => setNow(Date.now()), 20_000);
    return () => window.clearInterval(timer);
  }, []);

  const load = useCallback(async (nextLang: Lang, options?: { silent?: boolean }) => {
    if (!options?.silent) setLoading(true);
    try {
      const response = await fetch(`/api/libraries?lang=${nextLang}`, { cache: "no-store" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const payload = (await response.json()) as LibraryFeed;
      if (!Array.isArray(payload.libraries) || payload.libraries.length === 0) {
        throw new Error("empty payload");
      }
      setFeed(payload);
      setLang(nextLang);
      setError(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "unknown error");
    } finally {
      if (!options?.silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialFeed) {
      void load("zh-HK");
    }
  }, [initialFeed, load]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setInterval(() => {
      void load(lang, { silent: true });
    }, REFRESH_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [hydrated, lang, load]);

  const slots = useMemo(() => sessionSlots(libraries), [libraries]);
  const liveSlot = useMemo(
    () => (now ? slots.find((slot) => isSlotLive(slot, new Date(now))) : undefined),
    [slots, now],
  );
  const effectiveSlot = useMemo(() => {
    if (slotKey && slots.some((slot) => slot.key === slotKey)) return slotKey;
    return liveSlot?.key ?? slots[0]?.key ?? null;
  }, [slotKey, slots, liveSlot]);

  const liveIndex = liveSlot ? slots.findIndex((slot) => slot.key === liveSlot.key) : -1;
  const slotTag = (index: number) => {
    if (index === liveIndex) return copy.slotNow;
    if (liveIndex >= 0 && index < liveIndex) return copy.slotPast;
    if (index === liveIndex + 1 || (liveIndex === -1 && index === 0)) return copy.slotNext;
    return copy.slotLater;
  };

  const filtered = useMemo(
    () =>
      sortByAvailability(
        filterLibraries(libraries, {
          district,
          query,
          openOnly,
          seatsOnly,
          favouritesOnly,
          favourites,
          slotKey: effectiveSlot,
        }),
        effectiveSlot,
      ),
    [libraries, district, query, openOnly, seatsOnly, favouritesOnly, favourites, effectiveSlot],
  );

  const counts = useMemo(() => districtCounts(libraries), [libraries]);
  const selectedLibrary = useMemo(() => {
    const explicit = libraries.find((library) => library.code === selected);
    return explicit ?? filtered[0] ?? libraries[0] ?? null;
  }, [libraries, selected, filtered]);

  const seatsNow = useMemo(
    () => libraries.reduce((sum, library) => sum + availableAt(library, effectiveSlot), 0),
    [libraries, effectiveSlot],
  );

  const toggleFavourite = useCallback((code: string) => {
    setFavourites((previous) => {
      const next = previous.includes(code) ? previous.filter((item) => item !== code) : [...previous, code];
      try {
        window.localStorage.setItem(FAV_KEY, JSON.stringify(next));
      } catch {
        /* storage disabled — keep in-memory only */
      }
      return next;
    });
  }, []);

  const stampLibrary = useCallback((code: string) => {
    setStamps((previous) => {
      const current = previous[code];
      const next: StampRecord = {
        ...previous,
        [code]: { count: (current?.count ?? 0) + 1, last: new Date().toISOString() },
      };
      try {
        window.localStorage.setItem(STAMP_KEY, JSON.stringify(next));
      } catch {
        /* storage disabled */
      }
      return next;
    });
  }, []);

  const handleTimerComplete = useCallback(() => {
    if (!selectedLibrary) return;
    stampLibrary(selectedLibrary.code);
  }, [selectedLibrary, stampLibrary]);

  const scrollToId = (id: string) => {
    const element = document.getElementById(id);
    element?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const navItems = [
    { key: "dashboard", label: copy.navDashboard, icon: <GridIcon size={17} />, action: () => window.scrollTo({ top: 0, behavior: "smooth" }) },
    {
      key: "find",
      label: copy.navFind,
      icon: <CompassIcon size={17} />,
      action: () => {
        searchRef.current?.focus();
        searchRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      },
    },
    {
      key: "seats",
      label: copy.navSeats,
      icon: <SeatIcon size={17} />,
      action: () => {
        setSeatsOnly(true);
        setFavouritesOnly(false);
        scrollToId("libraries");
      },
    },
    {
      key: "pc",
      label: copy.navPc,
      icon: <MonitorIcon size={17} />,
      action: () => {
        setSeatsOnly(true);
        setQuery("");
        scrollToId("libraries");
      },
    },
    {
      key: "favourites",
      label: copy.navFavourites,
      icon: <BookmarkIcon size={17} />,
      action: () => {
        setFavouritesOnly(true);
        scrollToId("libraries");
      },
    },
    { key: "timer", label: copy.navTimer, icon: <ClockIcon size={17} />, action: () => setTimerOpen(true) },
    { key: "about", label: copy.navAbout, icon: <HelpIcon size={17} />, action: () => scrollToId("about-data") },
  ];

  const activeFilterCount = [openOnly, seatsOnly, favouritesOnly, Boolean(district), Boolean(query)].filter(Boolean).length;
  const updatedLabel = feed?.updatedAt ? hkTime(feed.updatedAt, lang) : "—";
  const dayLabel = feed?.updatedAt ? hkDayLabel(feed.updatedAt, lang) : "";

  return (
    <div className={`lp-page${timerOpen ? " lp-page--timer-open" : ""}`}>
      <div className="lp-frame">
        <aside className="lp-side" aria-label={copy.brand}>
          <div className="brand">
            <span className="brand__mark">
              <LibraryMark size={26} />
            </span>
            <span className="brand__text">
              <span className="brand__name">{copy.brand}</span>
              <span className="brand__tag">{copy.tagline}</span>
            </span>
          </div>

          <div className="libcard-hero">
            <div className="libcard-hero__label">
              <LibraryMark size={13} /> {copy.cardWelcome}
            </div>
            <div className="libcard-hero__title">{copy.cardTitle}</div>
            <div className="libcard-hero__motto">{copy.cardMotto}</div>
            <div style={{ display: "flex", gap: 8, marginTop: 10, fontSize: 11, color: "rgba(242,232,208,.8)" }}>
              <span>
                <StarIcon size={11} filled /> {favourites.length}
              </span>
              <span>·</span>
              <span>
                {copy.stamp} {Object.values(stamps).reduce((sum, item) => sum + item.count, 0)}
              </span>
            </div>
          </div>

          <nav className="nav" aria-label={copy.brand}>
            {navItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className="nav__item"
                aria-current={item.key === "dashboard" && activeFilterCount === 0 ? "true" : "false"}
                onClick={item.action}
              >
                {item.icon}
                {item.label}
                {item.key === "favourites" && favourites.length > 0 ? <span className="nav__badge">{favourites.length}</span> : null}
              </button>
            ))}
          </nav>

          <div className="side__art" aria-hidden>
            <svg viewBox="0 0 200 90" width="100%" height="100%" preserveAspectRatio="xMidYMax meet">
              <g stroke="currentColor" fill="none" strokeWidth="1" opacity="0.8">
                <path d="M8 78h184" />
                <path d="M22 78V44h26v34M56 78V34h30v44M96 78V40h26v38M132 78V30h30v48" />
                <path d="M18 44h34M52 34h38M92 40h34M128 30h38" />
                <path d="M30 52h8M30 62h8M62 44h8M62 56h8M62 68h8M102 50h8M102 62h8M140 40h8M140 54h8M140 68h8" />
                <path d="M4 84h192" />
              </g>
            </svg>
          </div>
        </aside>

        <main className="lp-main">
          <header className="topbar">
            <div className="brand">
              <span className="brand__mark">
                <LibraryMark size={24} />
              </span>
              <span className="brand__text">
                <span className="brand__name">{copy.brand}</span>
                <span className="brand__tag">{copy.tagline}</span>
              </span>
            </div>

            <div className="topbar__meta">
              <span className="stamp-chip" aria-live="polite">
                <span className={`dot${feed ? " dot--live" : ""}`} />
                {copy.updated} <strong>{updatedLabel}</strong>
                {dayLabel ? <span style={{ opacity: 0.7, marginLeft: 5 }}>· {dayLabel}</span> : null}
              </span>

              <div className="lang-switch" role="group" aria-label="Language">
                <button type="button" aria-pressed={lang === "zh-HK"} onClick={() => void load("zh-HK")}>
                  中文
                </button>
                <button type="button" aria-pressed={lang === "en-US"} onClick={() => void load("en-US")}>
                  EN
                </button>
              </div>

              <span className="stamp-chip" title={copy.navFavourites} data-testid="fav-count">
                <StarIcon size={13} filled={favourites.length > 0} />
                {copy.favouritesShort} <strong>{favourites.length}</strong>
              </span>

              <button
                type="button"
                className="btn btn--solid btn--icon"
                onClick={() => void load(lang)}
                aria-label={copy.refresh}
                disabled={loading}
              >
                <RefreshIcon size={15} />
                <span className={loading ? "opacity-60" : ""}>{loading ? copy.refreshing : copy.refresh}</span>
              </button>
            </div>
          </header>

          <nav className="m-nav" aria-label={copy.brand}>
            {navItems.map((item) => (
              <button key={`m-${item.key}`} type="button" onClick={item.action}>
                {item.label}
              </button>
            ))}
          </nav>

          <section className="toolbar" aria-label={copy.searchLabel}>
            <div className="search">
              <SearchIcon size={16} />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={copy.searchPlaceholder}
                aria-label={copy.searchLabel}
              />
              {query ? (
                <button type="button" className="search__clear" onClick={() => setQuery("")} aria-label={copy.clearSearch}>
                  <CloseIcon size={14} />
                </button>
              ) : null}
            </div>

            <div className="filters">
              <button type="button" className="toggle" aria-pressed={openOnly} onClick={() => setOpenOnly((value) => !value)}>
                <span className="toggle__dot" />
                {copy.openOnly}
              </button>
              <button type="button" className="toggle" aria-pressed={seatsOnly} onClick={() => setSeatsOnly((value) => !value)}>
                <span className="toggle__dot" />
                {copy.seatsOnly}
              </button>
              <button
                type="button"
                className="toggle"
                aria-pressed={favouritesOnly}
                onClick={() => setFavouritesOnly((value) => !value)}
              >
                <span className="toggle__dot" />
                {copy.favOnly} ({favourites.length})
              </button>
            </div>
          </section>

          <section className="slotbar" aria-label={copy.slotHeading}>
            <span className="slotbar__label">{copy.slotHeading}</span>
            {slots.map((slot, index) => (
              <button
                key={slot.key}
                type="button"
                className={`slot${liveIndex >= 0 && index < liveIndex ? " slot--past" : ""}`}
                aria-pressed={effectiveSlot === slot.key}
                onClick={() => setSlotKey(slot.key)}
              >
                <span className="slot__time">
                  {hkTime(slot.start, lang)}–{hkTime(slot.end, lang)}
                </span>
                <span className="slot__tag">{slotTag(index)}</span>
              </button>
            ))}
            {slots.length === 0 ? <span style={{ fontSize: 12, color: "var(--muted)" }}>{copy.notOffered}</span> : null}
            <span className="slotbar__note">{copy.sessionNote}</span>
          </section>

          <section className="pill-row" aria-label={copy.allDistricts}>
            <button type="button" className="pill" aria-pressed={district === null} onClick={() => setDistrict(null)}>
              {copy.allDistricts}
              <span className="pill__count">{libraries.length}</span>
            </button>
            {DISTRICTS.map((entry) => {
              const count = counts.get(entry.key) ?? 0;
              return (
                <button
                  key={entry.key}
                  type="button"
                  className={`pill${count === 0 ? " pill--empty" : ""}`}
                  aria-pressed={district === entry.key}
                  onClick={() => setDistrict(entry.key)}
                >
                  {lang === "zh-HK" ? entry.zh : entry.en}
                  <span className="pill__count">{count}</span>
                </button>
              );
            })}
          </section>

          {feed ? (
            <section className="stats" aria-label={copy.statsOpen}>
              <div className="stat">
                <div className="stat__label">{copy.statsOpen}</div>
                <div className="stat__value">
                  {feed.openCount}
                  <small>/ {libraries.length}</small>
                </div>
              </div>
              <div className="stat">
                <div className="stat__label">{copy.statsSeats}</div>
                <div className="stat__value">
                  {seatsNow}
                  <small>{copy.freeSeats}</small>
                </div>
              </div>
              <div className="stat">
                <div className="stat__label">{copy.statsLibraries}</div>
                <div className="stat__value">{libraries.length}</div>
              </div>
              <div className="stat">
                <div className="stat__label">{copy.statsDistricts}</div>
                <div className="stat__value">
                  {feed.districtCount}
                  <small>/ 18</small>
                </div>
              </div>
            </section>
          ) : null}

          {error && feed ? (
            <div className="notice notice--error" role="status">
              <span>
                <strong>{copy.errorTitle}</strong> · {error}
              </span>
              <button type="button" className="btn btn--sm" onClick={() => void load(lang)}>
                {copy.retry}
              </button>
            </div>
          ) : null}

          {!feed && loading ? (
            <div className="grid" aria-busy="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <div className="skeleton" key={index} />
              ))}
            </div>
          ) : null}

          {!feed && !loading ? (
            <div className="notice notice--error" role="alert">
              <span>
                <strong>{copy.errorTitle}</strong> — {copy.errorBody}
              </span>
              <button type="button" className="btn btn--sm" onClick={() => void load(lang)}>
                {copy.retry}
              </button>
            </div>
          ) : null}

          {selectedLibrary ? (
            <Spotlight
              library={selectedLibrary}
              slots={slots}
              activeSlot={effectiveSlot}
              now={now}
              lang={lang}
              copy={copy}
              isFavourite={favourites.includes(selectedLibrary.code)}
              stampCount={stamps[selectedLibrary.code]?.count ?? 0}
              onToggleFavourite={() => toggleFavourite(selectedLibrary.code)}
            />
          ) : null}

          <section id="libraries" ref={listRef} aria-label={copy.listHeading} style={{ scrollMarginTop: 12 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
              <h2
                style={{
                  fontFamily: "var(--font-display), Georgia, serif",
                  fontSize: 18,
                  margin: 0,
                  color: "var(--ink-deep)",
                  letterSpacing: "0.01em",
                }}
              >
                {copy.listHeading}
              </h2>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>
                {filtered.length}
                {lang === "zh-HK" ? ` ${copy.listCount}` : ` ${copy.statsLibraries}`}
              </span>
              {district ? (
                <span className="district-tag">
                  {lang === "zh-HK" ? DISTRICTS.find((d) => d.key === district)?.zh : DISTRICTS.find((d) => d.key === district)?.en}
                </span>
              ) : null}
            </div>

            {filtered.length === 0 ? (
              <div className="notice" role="status">
                <span>
                  <strong>{copy.emptyTitle}</strong> — {copy.emptyBody}
                </span>
                <button
                  type="button"
                  className="btn btn--sm"
                  onClick={() => {
                    setDistrict(null);
                    setQuery("");
                    setOpenOnly(false);
                    setSeatsOnly(false);
                    setFavouritesOnly(false);
                  }}
                >
                  {copy.reset}
                </button>
              </div>
            ) : (
              <div className="grid">
                {filtered.map((library) => (
                  <LibraryCard
                    key={library.code}
                    library={library}
                    slotKey={effectiveSlot}
                    lang={lang}
                    copy={copy}
                    isFavourite={favourites.includes(library.code)}
                    isSelected={selectedLibrary?.code === library.code}
                    stampCount={stamps[library.code]?.count ?? 0}
                    onSelect={() => {
                      setSelected(library.code);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    onToggleFavourite={() => toggleFavourite(library.code)}
                  />
                ))}
              </div>
            )}
          </section>

          <footer className="foot" id="about-data">
            <div style={{ maxWidth: "62ch" }}>
              <div>
                <strong>{copy.source}</strong>
              </div>
              <div>{copy.sourceNote}</div>
              <div style={{ marginTop: 4 }}>{copy.footerNote}</div>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <a href="https://www.hkpl.gov.hk/" target="_blank" rel="noopener noreferrer">
                {copy.hkpl}
              </a>
              <span aria-hidden>·</span>
              <span>MIT © 2026</span>
            </div>
          </footer>
        </main>
      </div>

      <FlipClock
        copy={copy}
        lang={lang}
        open={timerOpen}
        onOpenChange={setTimerOpen}
        targetName={selectedLibrary?.name ?? null}
        stampCount={selectedLibrary ? (stamps[selectedLibrary.code]?.count ?? 0) : 0}
        onComplete={handleTimerComplete}
      />
    </div>
  );
}
