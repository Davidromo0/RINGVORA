import React, { useMemo, useRef, useState } from 'react';

export interface VirtualWindowInput {
  totalCount: number;
  itemHeight: number;
  containerHeight: number;
  scrollTop: number;
  overscan?: number;
  threshold?: number;
}

export interface VirtualWindowResult {
  virtualized: boolean;
  startIndex: number;
  endIndex: number;
  offsetTop: number;
  totalHeight: number;
}

/**
 * Pure window calculation for zero-dependency list virtualization.
 * Below `threshold` (default 60 items), renders all items directly without windowing.
 */
export function computeVirtualWindow({
  totalCount,
  itemHeight,
  containerHeight,
  scrollTop,
  overscan = 5,
  threshold = 60,
}: VirtualWindowInput): VirtualWindowResult {
  const safeTotal = Math.max(0, Math.floor(totalCount));
  const safeItemHeight = Math.max(1, itemHeight);
  const totalHeight = safeTotal * safeItemHeight;

  if (safeTotal <= threshold) {
    return {
      virtualized: false,
      startIndex: 0,
      endIndex: safeTotal,
      offsetTop: 0,
      totalHeight,
    };
  }

  const safeScrollTop = Math.max(0, Math.min(scrollTop, Math.max(0, totalHeight - containerHeight)));
  const visibleStart = Math.floor(safeScrollTop / safeItemHeight);
  const visibleCount = Math.ceil(Math.max(containerHeight, safeItemHeight) / safeItemHeight);
  const startIndex = Math.max(0, visibleStart - overscan);
  const endIndex = Math.min(safeTotal, visibleStart + visibleCount + overscan);

  return {
    virtualized: true,
    startIndex,
    endIndex,
    offsetTop: startIndex * safeItemHeight,
    totalHeight,
  };
}

export interface VirtualListProps<T> {
  items: T[];
  itemHeight: number;
  maxHeight?: number;
  overscan?: number;
  threshold?: number;
  className?: string;
  getKey: (item: T, index: number) => string | number;
  renderItem: (item: T, index: number) => React.ReactNode;
}

/**
 * Zero-dependency virtualized vertical list.
 * Activates DOM windowing automatically when `items.length > threshold` (60).
 */
export function VirtualList<T>({
  items,
  itemHeight,
  maxHeight = 520,
  overscan = 5,
  threshold = 60,
  className = '',
  getKey,
  renderItem,
}: VirtualListProps<T>): React.ReactElement {
  const [scrollTop, setScrollTop] = useState(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const win = useMemo(
    () =>
      computeVirtualWindow({
        totalCount: items.length,
        itemHeight,
        containerHeight: maxHeight,
        scrollTop,
        overscan,
        threshold,
      }),
    [items.length, itemHeight, maxHeight, scrollTop, overscan, threshold]
  );

  if (!win.virtualized) {
    return (
      <div className={className} data-virtualized="false">
        {items.map((item, idx) => (
          <React.Fragment key={getKey(item, idx)}>{renderItem(item, idx)}</React.Fragment>
        ))}
      </div>
    );
  }

  const slice = items.slice(win.startIndex, win.endIndex);

  return (
    <div
      ref={scrollRef}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      style={{ maxHeight, overflowY: 'auto' }}
      className={className}
      data-virtualized="true"
      data-rendered-count={slice.length}
      data-total-count={items.length}
    >
      <div style={{ height: win.totalHeight, position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: win.offsetTop,
            left: 0,
            right: 0,
          }}
        >
          {slice.map((item, localIdx) => {
            const realIndex = win.startIndex + localIdx;
            return (
              <div key={getKey(item, realIndex)} style={{ height: itemHeight }}>
                {renderItem(item, realIndex)}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
