"use client";

import { useState, useEffect, useRef } from "react";

interface AnimatedPrice {
  displayPrice: number;
  price: number;
  change: number;
  direction: "up" | "down" | "neutral";
  flash: "green" | "red" | "none";
}

export function useRealtimePrice(
  basePrice: number,
  isLive: boolean,
  tickInterval = 2500
): AnimatedPrice {
  const [displayPrice, setDisplayPrice] = useState(basePrice);
  const [flash, setFlash] = useState<"green" | "red" | "none">("none");
  const lastPriceRef = useRef(basePrice);
  const baseRef = useRef(basePrice);

  useEffect(() => {
    baseRef.current = basePrice;
    lastPriceRef.current = basePrice;
    setDisplayPrice(basePrice);
    setFlash("none");
  }, [basePrice]);

  useEffect(() => {
    if (!isLive) return;

    const interval = setInterval(() => {
      const volatility = baseRef.current * 0.0003;
      const movement = (Math.random() - 0.5) * 2 * volatility;
      const newPrice = lastPriceRef.current + movement;
      lastPriceRef.current = newPrice;
      setDisplayPrice(newPrice);
      setFlash(movement >= 0 ? "green" : "red");
      setTimeout(() => setFlash("none"), 400);
    }, tickInterval);

    return () => clearInterval(interval);
  }, [isLive, tickInterval]);

  const direction: "up" | "down" | "neutral" =
    displayPrice > baseRef.current ? "up"
    : displayPrice < baseRef.current ? "down"
    : "neutral";

  const change = displayPrice - baseRef.current;

  return { displayPrice, price: basePrice, change, direction, flash };
}
