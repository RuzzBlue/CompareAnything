import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check } from 'lucide-react';

export interface MenuAnchor {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface MenuItemDef {
  label: string;
  icon?: ReactNode;
  onClick?: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
  checked?: boolean;
  separatorBefore?: boolean;
}

interface FloatingMenuProps {
  anchor: MenuAnchor;
  items: MenuItemDef[];
  onClose: () => void;
  align?: 'left' | 'right';
  label?: string;
}

export function FloatingMenu({ anchor, items, onClose, align = 'right', label = 'Actions' }: FloatingMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;

    let left = align === 'right' ? anchor.right - width : anchor.left;
    left = Math.min(Math.max(10, left), Math.max(10, viewportW - width - 10));

    let top = anchor.bottom + 7;
    if (top + height > viewportH - 10) {
      top = anchor.top - height - 7;
    }
    top = Math.max(10, top);

    setPosition({ left, top });
  }, [anchor, align]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const close = () => onClose();
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [onClose]);

  return createPortal(
    <>
      <div
        className="menu-backdrop"
        onMouseDown={onClose}
        onContextMenu={(event) => {
          event.preventDefault();
          onClose();
        }}
      />
      <div
        ref={menuRef}
        className="floating-menu"
        role="menu"
        aria-label={label}
        style={{
          left: position?.left ?? -9999,
          top: position?.top ?? -9999,
          visibility: position ? 'visible' : 'hidden',
        }}
      >
        {items.map((item, index) => (
          <Fragment key={`${item.label}-${index}`}>
            {item.separatorBefore && <div className="menu-sep" role="separator" />}
            <button
              type="button"
              role="menuitem"
              className={`menu-item${item.tone === 'danger' ? ' is-danger' : ''}`}
              disabled={item.disabled}
              onClick={() => {
                if (item.disabled) return;
                item.onClick?.();
                onClose();
              }}
            >
              {item.icon && <span className="menu-item-icon">{item.icon}</span>}
              <span className="menu-item-label">{item.label}</span>
              {item.checked && <Check size={15} className="menu-check" aria-hidden="true" />}
            </button>
          </Fragment>
        ))}
      </div>
    </>,
    document.body,
  );
}
