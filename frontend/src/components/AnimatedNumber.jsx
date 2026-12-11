import { useEffect, useRef, useState } from "react";

/**
 * Smoothly animates a numeric metric when its target value changes.
 * Respects prefers-reduced-motion automatically.
 */
export default function AnimatedNumber({ value, duration = 650, decimals = 0, prefix = "", suffix = "" }) {
  const numericTarget = typeof value === "number" ? value : parseFloat(value);
  const isValidNumber = Number.isFinite(numericTarget);

  const [displayValue, setDisplayValue] = useState(isValidNumber ? numericTarget : 0);
  const prevRef = useRef(isValidNumber ? numericTarget : 0);

  useEffect(() => {
    if (!isValidNumber) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const startVal = prevRef.current;
    const endVal = numericTarget;

    if (prefersReduced || startVal === endVal) {
      prevRef.current = endVal;
      const id = requestAnimationFrame(() => setDisplayValue(endVal));
      return () => cancelAnimationFrame(id);
    }

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const current = startVal + (endVal - startVal) * eased;
      setDisplayValue(current);

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = endVal;
        setDisplayValue(endVal);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      prevRef.current = endVal;
    };
  }, [numericTarget, isValidNumber, duration]);

  if (!isValidNumber) {
    return (
      <span>
        {prefix}
        {value}
        {suffix}
      </span>
    );
  }

  const formatted =
    decimals > 0
      ? Number(displayValue).toFixed(decimals)
      : Math.round(Number(displayValue)).toLocaleString();

  return (
    <span>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
