"use client";

import { availableAt, pickSession } from "@/lib/library";
import { rangeLabel } from "@/lib/datetime";
import type { Copy } from "@/lib/i18n";
import type { Lang, Library } from "@/lib/types";
import { BrickMeter } from "./BrickMeter";
import { PinIcon, StarIcon } from "./Icons";

interface Props {
  library: Library;
  slotKey: string | null;
  lang: Lang;
  copy: Copy;
  isFavourite: boolean;
  isSelected: boolean;
  stampCount: number;
  onSelect: () => void;
  onToggleFavourite: () => void;
}

export function LibraryCard({
  library,
  slotKey,
  lang,
  copy,
  isFavourite,
  isSelected,
  stampCount,
  onSelect,
  onToggleFavourite,
}: Props) {
  const session = pickSession(library, slotKey);
  const total = availableAt(library, slotKey);
  const groups = session?.groups ?? [];
  const visible = groups.slice(0, 2);
  const remainingGroups = Math.max(0, groups.length - visible.length);

  return (
    <article
      className="lib-card"
      role="button"
      tabIndex={0}
      aria-current={isSelected}
      aria-label={`${library.name}${library.isOpen ? " · " + copy.statusOpen : " · " + copy.statusClosed}`}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <div className="lib-card__head">
        <div style={{ minWidth: 0 }}>
          <h3 className="lib-card__name">{library.name}</h3>
          <div className="lib-card__sub">
            <span>{library.district}</span>
            <span aria-hidden>·</span>
            <span>{library.code}</span>
          </div>
        </div>
        <button
          type="button"
          className="fav"
          aria-pressed={isFavourite}
          aria-label={`${isFavourite ? "取消收藏" : "收藏"} ${library.name}`}
          onClick={(event) => {
            event.stopPropagation();
            onToggleFavourite();
          }}
        >
          <StarIcon size={18} filled={isFavourite} />
        </button>
      </div>

      <p className="lib-card__addr">
        <PinIcon size={11} />
        <span>{library.address || "—"}</span>
      </p>

      <span className={`badge ${library.isOpen ? "badge--open" : "badge--closed"}`} style={{ alignSelf: "flex-start" }}>
        {library.isOpen ? copy.statusOpen : copy.statusClosed}
      </span>

      <div className="groups">
        {visible.length === 0 ? (
          <div className="group">
            <span className="group__name">{copy.notOffered}</span>
            <span className="group__count">—</span>
          </div>
        ) : (
          visible.map((group) => (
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
        {remainingGroups > 0 ? (
          <span style={{ fontSize: 11, color: "var(--muted)" }}>
            +{remainingGroups} {lang === "zh-HK" ? "個組別" : "more groups"}
          </span>
        ) : null}
      </div>

      <div className="mini-sessions">
        {library.sessions.map((item) => (
          <span className={`mini-session${item.start === slotKey ? " mini-session--active" : ""}`} key={item.start}>
            {rangeLabel(item.start, item.end, lang)} <strong>{item.groups.reduce((sum, g) => sum + g.available, 0)}</strong>
          </span>
        ))}
      </div>

      <div className="lib-card__foot">
        <span style={{ fontSize: 11, color: "var(--muted)" }}>{copy.sessionTotal}</span>
        <span className="lib-card__seats">
          <strong>{total}</strong> {copy.freeSeats}
        </span>
      </div>

      {stampCount > 0 ? (
        <div className="stamp" aria-label={`${copy.stamp} × ${stampCount}`}>
          <span>
            {copy.stamp}
            <small>× {stampCount}</small>
          </span>
        </div>
      ) : null}
    </article>
  );
}
