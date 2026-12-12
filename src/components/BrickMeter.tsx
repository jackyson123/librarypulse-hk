import { availabilityLevel } from "@/lib/library";

export function BrickMeter({ available }: { available: number }) {
  const capped = Math.min(available, 12);
  const level = availabilityLevel(available);
  return (
    <div className="bricks" aria-hidden>
      {available === 0 ? (
        <i className="brick brick--done" />
      ) : (
        Array.from({ length: capped }).map((_, index) => (
          <i key={index} className={`brick ${level === "low" ? "brick--low" : "brick--on"}`} />
        ))
      )}
      {available > 12 ? <span className="brick__more">+{available - 12}</span> : null}
    </div>
  );
}
