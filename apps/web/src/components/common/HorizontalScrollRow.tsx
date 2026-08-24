import React, { useRef, useState, useEffect, useCallback } from 'react';

interface HorizontalScrollRowProps {
  children: React.ReactNode;
  className?: string;
  scrollStep?: number;
}

export const HorizontalScrollRow: React.FC<HorizontalScrollRowProps> = ({
  children,
  className = '',
  scrollStep = 520
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkScrollability = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    const hasLeft = el.scrollLeft > 10;
    const hasRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 10;

    setCanScrollLeft(hasLeft);
    setCanScrollRight(hasRight);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    checkScrollability();

    const handleResize = () => checkScrollability();
    window.addEventListener('resize', handleResize);

    const observer = new MutationObserver(() => checkScrollability());
    observer.observe(el, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('resize', handleResize);
      observer.disconnect();
    };
  }, [checkScrollability, children]);

  const handleScrollLeft = () => {
    const el = scrollRef.current;
    if (el) {
      el.scrollBy({ left: -scrollStep, behavior: 'smooth' });
    }
  };

  const handleScrollRight = () => {
    const el = scrollRef.current;
    if (el) {
      el.scrollBy({ left: scrollStep, behavior: 'smooth' });
    }
  };

  return (
    <div className="horizontal-scroll-row-wrapper" onMouseEnter={checkScrollability}>
      {canScrollLeft && (
        <button
          type="button"
          className="row-scroll-arrow-btn left-arrow"
          onClick={handleScrollLeft}
          aria-label="Scroll left"
        >
          ‹
        </button>
      )}

      <div
        ref={scrollRef}
        className={`horizontal-scroll-viewport ${className}`}
        onScroll={checkScrollability}
      >
        {children}
      </div>

      {canScrollRight && (
        <button
          type="button"
          className="row-scroll-arrow-btn right-arrow"
          onClick={handleScrollRight}
          aria-label="Scroll right"
        >
          ›
        </button>
      )}
    </div>
  );
};
