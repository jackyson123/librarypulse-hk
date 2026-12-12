"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clockParts } from "@/lib/datetime";
import type { Copy } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { ChevronIcon, SoundIcon } from "./Icons";

const PRESETS = [15, 25, 50] as const;

interface Props {
  copy: Copy;
  lang: Lang;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetName: string | null;
  stampCount: number;
  onComplete: () => void;
}

function FlipDigit({ value }: { value: string }) {
  const [current, setCurrent] = useState(value);
  const [previous, setPrevious] = useState(value);
  const [flipping, setFlipping] = useState(false);

  useEffect(() => {
    if (value === current) return;
    setPrevious(current);
    setCurrent(value);
    setFlipping(true);
    const timer = window.setTimeout(() => setFlipping(false), 320);
    return () => window.clearTimeout(timer);
  }, [value, current]);

  return (
    <span className="flip-digit">
      <span className="flip-digit__face">{current}</span>
      {flipping ? (
        <span className="flip-digit__leaf">
          <span>{previous}</span>
        </span>
      ) : null}
    </span>
  );
}

export function FlipClock({ copy, lang, open, onOpenChange, targetName, stampCount, onComplete }: Props) {
  const [minutes, setMinutes] = useState(25);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [finished, setFinished] = useState(false);
  const [customValue, setCustomValue] = useState("40");
  const [showCustom, setShowCustom] = useState(false);

  const endAtRef = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const lastTickRef = useRef<number>(-1);
  const completeRef = useRef(onComplete);

  useEffect(() => {
    completeRef.current = onComplete;
  }, [onComplete]);

  const ensureAudio = useCallback(() => {
    if (typeof window === "undefined") return null;
    try {
      if (!audioRef.current) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        audioRef.current = new Ctor();
      }
      if (audioRef.current.state === "suspended") {
        void audioRef.current.resume();
      }
      return audioRef.current;
    } catch {
      return null;
    }
  }, []);

  const playClick = useCallback(() => {
    if (!soundOn) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1560, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.05);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.05, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      /* audio unavailable — silent fallback */
    }
  }, [ensureAudio, soundOn]);

  const playChime = useCallback(() => {
    const ctx = ensureAudio();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99].forEach((freq, index) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        const start = now + index * 0.14;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.09, start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.55);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.6);
      });
    } catch {
      /* audio unavailable — silent fallback */
    }
  }, [ensureAudio]);

  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const endAt = endAtRef.current;
      if (!endAt) return;
      const next = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      setRemaining(next);
      if (next !== lastTickRef.current) {
        lastTickRef.current = next;
        if (next > 0) playClick();
      }
      if (next <= 0) {
        endAtRef.current = null;
        setRunning(false);
        setFinished(true);
        playChime();
        completeRef.current();
      }
    };
    tick();
    const timer = window.setInterval(tick, 250);
    return () => window.clearInterval(timer);
  }, [running, playChime, playClick]);

  const start = useCallback(() => {
    ensureAudio();
    const seconds = remaining > 0 ? remaining : minutes * 60;
    if (remaining <= 0) setRemaining(minutes * 60);
    endAtRef.current = Date.now() + seconds * 1000;
    lastTickRef.current = seconds;
    setFinished(false);
    setRunning(true);
  }, [ensureAudio, minutes, remaining]);

  const pause = useCallback(() => {
    const endAt = endAtRef.current;
    if (endAt) {
      setRemaining(Math.max(0, Math.round((endAt - Date.now()) / 1000)));
    }
    endAtRef.current = null;
    setRunning(false);
  }, []);

  const reset = useCallback(
    (nextMinutes?: number) => {
      endAtRef.current = null;
      setRunning(false);
      setFinished(false);
      const value = nextMinutes ?? minutes;
      setMinutes(value);
      setRemaining(value * 60);
    },
    [minutes],
  );

  const applyCustom = useCallback(() => {
    const parsed = Number(customValue);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.min(180, Math.max(1, Math.round(parsed)));
    setCustomValue(String(clamped));
    reset(clamped);
  }, [customValue, reset]);

  const parts = clockParts(remaining);
  const minuteDigits = parts.minutes.split("");
  const secondDigits = parts.seconds.split("");
  const progress = 1 - remaining / Math.max(1, minutes * 60);
  const displayLabel = running ? copy.pause : finished ? (lang === "zh-HK" ? "再嚟一節" : "Again") : copy.start;

  return (
    <div className="clock-dock" id="study-timer">
      <div className="clock" role="region" aria-label={copy.studyTitle}>
        <button type="button" className="clock__bar" aria-expanded={open} onClick={() => onOpenChange(!open)}>
          <span className="clock__bar-label">{copy.studyCollapsed}</span>
          {targetName ? (
            <span style={{ fontSize: 11.5, color: "var(--muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {targetName}
            </span>
          ) : null}
          <span className="clock__mini">
            {parts.minutes}:{parts.seconds}
            <span style={{ fontSize: 10, color: "var(--muted)", fontWeight: 500 }}>
              {running ? "●" : ""}
            </span>
            <ChevronIcon size={15} className={open ? "" : "rotate-180"} />
          </span>
        </button>

        {open ? (
          <div className="clock__body">
            <div className="clock__stage">
              <div className="clock__side">
                <strong>{copy.studyTitle}</strong>
                {copy.studySub}
              </div>
              <div>
                <div className="flip-set">
                  {minuteDigits.map((digit, index) => (
                    <FlipDigit key={`m-${index}`} value={digit} />
                  ))}
                  <span className="flip-colon">:</span>
                  {secondDigits.map((digit, index) => (
                    <FlipDigit key={`s-${index}`} value={digit} />
                  ))}
                </div>
                <div className="clock__label">
                  {copy.minutes} · {copy.seconds}
                </div>
              </div>
            </div>

            <div className="clock__panel">
              <div className="presets">
                {PRESETS.map((preset) => (
                  <button
                    type="button"
                    key={preset}
                    className="preset"
                    aria-pressed={!showCustom && minutes === preset}
                    onClick={() => {
                      setShowCustom(false);
                      reset(preset);
                    }}
                  >
                    {preset} {copy.minutes}
                  </button>
                ))}
                <button
                  type="button"
                  className="preset"
                  aria-pressed={showCustom}
                  onClick={() => setShowCustom((value) => !value)}
                >
                  {copy.custom}
                </button>
              </div>

              {showCustom ? (
                <div style={{ display: "flex", gap: 5, alignItems: "center" }}>
                  <input
                    aria-label={copy.customLabel}
                    type="number"
                    min={1}
                    max={180}
                    value={customValue}
                    onChange={(event) => setCustomValue(event.target.value)}
                    style={{
                      width: 62,
                      padding: "5px 7px",
                      borderRadius: 8,
                      border: "1px solid #c3ac7d",
                      background: "#fffaee",
                      fontSize: 12,
                      color: "#3a3222",
                    }}
                  />
                  <button type="button" className="preset" onClick={applyCustom}>
                    {copy.customApply}
                  </button>
                </div>
              ) : null}

              <div className="clock__actions">
                <button
                  type="button"
                  className="knob"
                  onClick={() => (running ? pause() : start())}
                  aria-label={displayLabel}
                >
                  {running ? "❚❚" : "▶"}
                </button>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <button type="button" className="preset" onClick={() => reset()}>
                    {copy.reset}
                  </button>
                  <button
                    type="button"
                    className="preset"
                    onClick={() => setSoundOn((value) => !value)}
                    aria-pressed={soundOn}
                    style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
                  >
                    <SoundIcon size={12} on={soundOn} />
                    {soundOn ? "ON" : "OFF"}
                  </button>
                </div>
                <div style={{ minWidth: 0, fontSize: 10.5, color: "#8a7c60", lineHeight: 1.35 }}>
                  <div>
                    {copy.stamp} · {stampCount}
                  </div>
                  <div
                    aria-hidden
                    style={{
                      marginTop: 5,
                      height: 4,
                      width: 74,
                      borderRadius: 999,
                      background: "#e4d6b6",
                      overflow: "hidden",
                    }}
                  >
                    <span
                      style={{
                        display: "block",
                        height: "100%",
                        width: `${Math.min(100, Math.round(progress * 100))}%`,
                        background: "linear-gradient(90deg,#2d6a4f,#5d9a76)",
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {open ? (
          <p className={`clock__hint${finished ? " clock__hint--done" : ""}`}>
            {finished ? `${copy.finishBanner} ${targetName ? "" : copy.noLibraryPicked}` : copy.timerHint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
