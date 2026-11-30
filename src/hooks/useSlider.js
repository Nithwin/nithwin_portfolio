import { useEffect, useRef, useState } from "react";

const pad2 = (n) => String(n).padStart(2, "0");

export function useSlider({
  itemCount,
  sliderIndex,
  setSliderIndex,
  isExpanded,
  setIsExpanded,
}) {
  const viewportRef = useRef(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth <= 768 : false
  );

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
      if (viewportRef.current) {
        setViewportWidth(viewportRef.current.clientWidth);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const gap = isMobile ? 20 : 32;
  const fallbackWidth =
    typeof window !== "undefined"
      ? Math.min(window.innerWidth - (isMobile ? 36 : 72), 1200)
      : 600;
  const width = viewportWidth || fallbackWidth;
  const cardWidth = isMobile ? width : (width - gap) / 2;

  const maxIndex = isMobile
    ? Math.max(0, itemCount - 1)
    : Math.max(0, itemCount - 2);

  const safeIndex = Math.min(Math.max(0, sliderIndex), maxIndex);
  const shiftX = isExpanded ? 0 : safeIndex * (cardWidth + gap);

  const handlePrev = () => {
    setIsExpanded(false);
    setSliderIndex((prev) => (prev <= 0 ? maxIndex : prev - 1));
  };

  const handleNext = () => {
    setIsExpanded(false);
    setSliderIndex((prev) => (prev >= maxIndex ? 0 : prev + 1));
  };

  const touchStartX = useRef(0);
  const touchStartY = useRef(0);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    const diffX = touchStartX.current - e.changedTouches[0].clientX;
    const diffY = touchStartY.current - e.changedTouches[0].clientY;
    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 40) {
      if (diffX > 0) handleNext();
      else handlePrev();
    }
  };

  const formatCounter = (noun) => {
    if (isExpanded) return `SHOWING ALL ${pad2(itemCount)} ${noun}`;
    if (isMobile) return `SHOWING ${pad2(safeIndex + 1)} OF ${pad2(itemCount)}`;
    return `SHOWING ${pad2(safeIndex + 1)}-${pad2(
      Math.min(itemCount, safeIndex + 2)
    )} OF ${pad2(itemCount)}`;
  };

  return {
    viewportRef,
    isMobile,
    gap,
    cardWidth,
    shiftX,
    handlePrev,
    handleNext,
    handleTouchStart,
    handleTouchEnd,
    formatCounter,
  };
}
