"use client";

import { useState } from "react";
import { availableAt, mapsUrl, pickSession, sessionTotal, type SessionSlot } from "@/lib/library";
import { hkDateTime, rangeLabel } from "@/lib/datetime";
import type { Copy } from "@/lib/i18n";
import type { Lang, Library } from "@/lib/types";
import { BrickMeter } from "./BrickMeter";
import { ArrowIcon, Facade, MailIcon, PhoneIcon, PinIcon, StarIcon } from "./Icons";

interface Props {
  library: Library;
  slots: SessionSlot[];
  activeSlot: string | null;
  now: number | null;
  lang: Lang;
  copy: Copy;
  isFavourite: boolean;
  stampCount: number;
  onToggleFavourite: () => void;
}

export function Spotlight({
  library,
  slots,
  activeSlot,
  now,
  lang,
  copy,
  isFavourite,
  stampCount,
  onToggleFavourite,
}: Props) {
  const [showAllGroups, setShowAllGroups] = useState(false);
  const session = pickSession(library, activeSlot);
  const groups = session?.groups ?? [];
  const visibleGroups = showAllGroups ? groups : groups.slice(0, 4);
  const total = availableAt(library, activeSlot);
  const maxTotal = Math.max(1, ...library.sessions.map((item) => sessionTotal(item)));

  return (
    <section className="spotlight" aria-label={`${library.name} · ${copy.groupsHeading}`}>
      <div className="spotlight__main">
        <div className="spotlight__top">
          <div className="facade">
            <Facade className="h-full w-full" />
          </div>
          <div style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            <div className="spotlight__title">
              <h2 className="spotlight__name">{library.name}</h2>
              <span className={`badge ${library.isOpen ? "badge--open" : "badge--closed"}`}>
                {library.isOpen ? copy.statusOpen : copy.statusClosed}
              </span>
              <span className="district-tag">{library.district}</span>
              <button
                type="button"
                className="fav"
                aria-pressed={isFavourite}
                aria-label={`${isFavourite ? "取消收藏" : "收藏"} ${library.name}`}
                onClick={onToggleFavourite}
                style={{ marginLeft: "auto" }}
              >
                <StarIcon size={20} filled={isFavourite} />
              </button>
            </div>
            <div className="meta-line">
              <span>
                <PinIcon size={12} />
                {library.address || "—"}
              </span>
              {library.phone ? (
                <span>
                  <PhoneIcon size={12} />
                  <a href={`tel:${library.phone.replace(/\s+/g, "")}`}>{library.phone}</a>
                </span>
              ) : null}
              {library.email ? (
                <span>
                  <MailIcon size={12} />
                  <a href={`mailto:${library.email}`}>{library.email}</a>
                </span>
              ) : null}
            </div>
            <div style={{ fontSize: 11.5, color: "var(--muted)" }}>
              {copy.updated}: {hkDateTime(library.updatedAt, lang)} · {library.code}
              {stampCount > 0 ? ` · ${copy.stampedTimes} ${stampCount}` : ""}
            </div>
          </div>
        </div>

        <div className="groups groups--wide">
          {groups.length === 0 ? (
            <div className="group">
              <span className="group__name">{copy.notOffered}</span>
              <span className="group__count">—</span>
            </div>
          ) : (
            visibleGroups.map((group) => (
              <div className="group" key={group.id}>
                <span className="group__name" title={group.name}>
                  {group.name}
                </span>
                <span className="group__count">
                  {group.available}
                  <small>{copy.freeSeats}</small>
                </span>
                <BrickMeter available={group.available} />
              </div>
            ))
          )}
          {groups.length > 4 ? (
            <button type="button" className="linkbtn" onClick={() => setShowAllGroups((value) => !value)}>
              {showAllGroups
                ? lang === "zh-HK" ? "收起組別" : "Show fewer"
                : lang === "zh-HK" ? `顯示全部 ${groups.length} 組` : `Show all ${groups.length} groups`}
            </button>
          ) : null}
        </div>
      </div>

      <aside className="spotlight__aside">
        <div className="aside__head">
          <span className="dot" />
          {copy.todayHeading}
        </div>

        {slots.length === 0 ? (
          <p style={{ fontSize: 12, color: "var(--muted)", margin: 0 }}>{copy.notOffered}</p>
        ) : (
          slots.map((slot) => {
            const item = library.sessions.find((entry) => entry.start === slot.key);
            const count = sessionTotal(item);
            const nowMs = now ?? 0;
            const live = nowMs >= new Date(slot.start).getTime() && nowMs < new Date(slot.end).getTime();
            const past = nowMs > 0 && new Date(slot.end).getTime() <= nowMs;
            const width = item ? Math.max(4, Math.round((count / maxTotal) * 100)) : 0;
            return (
              <div className={`session-row${live ? " session-row--live" : ""}${past ? " session-row--past" : ""}`} key={slot.key}>
                <span className="session-row__time">{rangeLabel(slot.start, slot.end, lang)}</span>
                <span className="session-row__bar">
                  <span
                    className={`session-row__fill${count === 0 ? " session-row__fill--full" : ""}`}
                    style={{ width: `${width}%` }}
                  />
                </span>
                <span className="session-row__count">{item ? `${count} ${copy.freeSeats}` : copy.notOffered}</span>
              </div>
            );
          })
        )}

        <div className="stamp-panel">
          <div className="stamp-panel__head">
            {copy.stamp} · {copy.stampedTimes} {stampCount}
          </div>
          {stampCount > 0 ? (
            <div className="stamp-panel__seal">
              <span>
                {copy.stamp}
                <small>× {stampCount}</small>
              </span>
            </div>
          ) : (
            <p className="stamp-panel__empty">{copy.timerHint}</p>
          )}
        </div>

        <div style={{ marginTop: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
          <div
            style={{
              display: "flex",
              alignItems: "baseline",
              gap: 8,
              borderTop: "1px dashed rgba(197,160,89,.5)",
              paddingTop: 10,
            }}
          >
            <span style={{ fontSize: 11.5, color: "var(--muted)" }}>{copy.seatTotalLabel}</span>
            <span
              style={{
                fontFamily: "var(--font-display), Georgia, serif",
                fontSize: 28,
                color: "var(--ink-deep)",
                fontVariantNumeric: "tabular-nums",
                lineHeight: 1,
              }}
            >
              {total}
            </span>
          </div>
          <a
            className="btn btn--solid"
            href={mapsUrl(library)}
            target="_blank"
            rel="noopener noreferrer"
            style={{ width: "100%" }}
          >
            <ArrowIcon size={14} />
            {copy.directions}
          </a>
          <a
            className="btn"
            href="https://www.hkpl.gov.hk/"
            target="_blank"
            rel="noopener noreferrer"
            style={{ width: "100%", fontSize: 12 }}
          >
            {copy.hkpl}
          </a>
        </div>
      </aside>
    </section>
  );
}
