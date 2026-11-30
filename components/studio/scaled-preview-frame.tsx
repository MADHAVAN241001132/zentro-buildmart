'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

/**
 * Renders a fixed-width device viewport (e.g. 1440px desktop, 768px tablet, 390px mobile)
 * inside a ResizeObserver-measured stage, scaling down proportionally when the host screen is
 * narrower than `targetWidth` so CSS media queries inside the iframe still fire at the true
 * target breakpoint without clipping or horizontal scrollbars.
 */
export function ScaledPreviewFrame({
  targetWidth,
  minHeight = 680,
  className = '',
  children,
}: {
  targetWidth: number;
  minHeight?: number;
  className?: string;
  children: ReactNode;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: targetWidth,
    height: minHeight,
  });

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      // Account for horizontal padding (32px) inside stage
      const availableW = Math.max(260, rect.width - 24);
      const availableH = Math.max(420, rect.height - 24);
      setStageSize({ width: availableW, height: availableH });
    };

    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  const scale = Math.min(1, stageSize.width / targetWidth);
  const scaledWidth = Math.round(targetWidth * scale);
  const unscaledHeight = Math.max(minHeight, Math.round(stageSize.height / scale));
  const scaledHeight = Math.round(unscaledHeight * scale);

  return (
    <div
      ref={stageRef}
      className={`flex h-full w-full flex-1 items-start justify-center overflow-y-auto overflow-x-hidden p-3 ${className}`}
    >
      <div
        className="relative shrink-0 overflow-hidden rounded-card border border-line bg-white shadow-2xl transition-all duration-200"
        style={{ width: `${scaledWidth}px`, height: `${scaledHeight}px` }}
      >
        <div
          style={{
            width: `${targetWidth}px`,
            height: `${unscaledHeight}px`,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
