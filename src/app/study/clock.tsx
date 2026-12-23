"use client";
import { useState, useEffect } from "react";
export function Clock({
  seconds,
  since,
}: {
  seconds: number;
  since: number | null;
}) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (since === null) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [since]);
  if (since !== null && now === null) return <p>Timer running</p>;
  const left = Math.max(
    0,
    3600 -
      seconds -
      (since === null
        ? 0
        : Math.max(0, Math.floor(((now ?? since) - since) / 1000))),
  );
  return (
    <p>
      Time remaining:{" "}
      <time>
        {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
      </time>
    </p>
  );
}
