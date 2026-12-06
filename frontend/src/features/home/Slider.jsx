import { Children, useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** True when a homepage list is made of featured items, which are shown as a slider instead of a grid. */
export const isFeaturedSet = (section, items) => Boolean(items?.length) && (section.featured?.length > 0 || items.every((item) => item.featured));

/**
 * A swipeable row with previous and next buttons. The scrollbar is hidden; touch, trackpad,
 * keyboard arrows on the buttons and the buttons themselves all move it.
 */
export function Slider({ label, children }) {
  const track = useRef(null);
  const reduced = useReducedMotion();
  const [edges, setEdges] = useState({ start: true, end: true });
  const items = Children.toArray(children);

  const measure = useCallback(() => {
    const el = track.current;
    if (el) setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);
  useEffect(() => {
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure, items.length]);

  const move = (direction) => track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.9, behavior: reduced ? 'auto' : 'smooth' });
  const arrow = 'grid size-11 place-items-center rounded-full border border-current disabled:opacity-30';

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <ul
        ref={track}
        onScroll={measure}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((item, index) => (
          <li key={item.key ?? index} className="w-[85%] shrink-0 snap-start sm:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]">{item}</li>
        ))}
      </ul>
      {!(edges.start && edges.end) && (
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={arrow} disabled={edges.start} onClick={() => move(-1)} aria-label={`Previous ${label}`}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" className={arrow} disabled={edges.end} onClick={() => move(1)} aria-label={`Next ${label}`}><ChevronRight aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
