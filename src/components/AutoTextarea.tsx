import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import type { TextareaHTMLAttributes } from 'react';

type AutoTextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'rows'> & {
  value: string;
};

/**
 * A borderless, auto-growing textarea. It behaves like editable text but keeps
 * the comfortable wrapping and caret behaviour of a real form control.
 */
export function AutoTextarea({ value, className, ...rest }: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const resize = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, []);

  useLayoutEffect(() => {
    resize();
  }, [value, resize]);

  useEffect(() => {
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [resize]);

  // Re-measure when the available width changes (adding an option, rotating a
  // tablet, or a webfont finishing its load) so wrapped text never gets clipped.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lastWidth = el.clientWidth;
    const observer = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - lastWidth) < 0.5) return;
      lastWidth = el.clientWidth;
      resize();
    });
    observer.observe(el);
    let cancelled = false;
    if (typeof document !== 'undefined' && 'fonts' in document) {
      void document.fonts.ready.then(() => {
        if (!cancelled) resize();
      });
    }
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [resize]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      className={['auto-textarea', className].filter(Boolean).join(' ')}
      onChange={resize}
      {...rest}
      // Keep our resize handler last so callers can never accidentally bypass it.
      onInput={(event) => {
        resize();
        rest.onInput?.(event);
      }}
    />
  );
}
