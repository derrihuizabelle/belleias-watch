"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode, type ToggleEvent } from "react";
import { CheckIcon } from "./icons";
import styles from "./menu.module.css";

const ITEM = '[role^="menuitem"]';
const GAP = 6;
const MARGIN = 8;

// Below the button and end-aligned with it (the buttons sit at the panel's end), flipped above when there is no
// room below; always inside the viewport.
function place(button: HTMLElement | null, menu: HTMLElement | null) {
  if (!button || !menu) return;
  const anchor = button.getBoundingClientRect();
  const { offsetWidth: width, offsetHeight: height } = menu;
  let top = anchor.bottom + GAP;
  if (top + height > innerHeight - MARGIN && anchor.top - GAP - height >= MARGIN) top = anchor.top - GAP - height;
  const left = Math.max(MARGIN, Math.min(anchor.right - width, innerWidth - width - MARGIN));
  menu.style.inset = `${top}px auto auto ${left}px`;
}

/**
 * Icon-only menu button (WAI-ARIA menu button pattern) on the native Popover API:
 * the button opens the menu without JavaScript, and the browser handles Escape and outside clicks.
 * Children are the items, each an element with role="menuitem" or "menuitemradio".
 */
export function Menu({ label, icon, children }: { label: string; icon: ReactNode; children: ReactNode }) {
  const id = useId();
  const menuId = `${id}-menu`;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const focusLastOnOpen = useRef(false);
  const [open, setOpen] = useState(false);

  const items = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>(ITEM) ?? []);

  // The panel scrolls and the window resizes under an open menu, so it follows the button.
  useEffect(() => {
    if (!open) return;
    const follow = () => place(buttonRef.current, menuRef.current);
    addEventListener("scroll", follow, { capture: true, passive: true });
    addEventListener("resize", follow);
    return () => {
      removeEventListener("scroll", follow, { capture: true });
      removeEventListener("resize", follow);
    };
  }, [open]);

  const onToggle = (event: ToggleEvent<HTMLDivElement>) => {
    const isOpen = event.newState === "open";
    setOpen(isOpen);
    if (isOpen) {
      place(buttonRef.current, menuRef.current);
      const list = items();
      (focusLastOnOpen.current ? list.at(-1) : list[0])?.focus();
      focusLastOnOpen.current = false;
    } else if (document.activeElement === document.body || menuRef.current?.contains(document.activeElement)) {
      // Escape and item choice already return focus; an outside click on blank space does not.
      buttonRef.current?.focus({ preventScroll: true });
    }
  };

  const onButtonKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    focusLastOnOpen.current = event.key === "ArrowUp";
    menuRef.current?.showPopover();
  };

  const onMenuKeyDown = (event: KeyboardEvent) => {
    const list = items();
    const index = list.indexOf(document.activeElement as HTMLElement);
    const target = {
      ArrowDown: list[(index + 1) % list.length],
      ArrowUp: list[(index - 1 + list.length) % list.length],
      Home: list[0],
      End: list.at(-1),
    }[event.key];
    if (target) {
      event.preventDefault();
      target.focus();
    } else if (event.key === "Tab") {
      menuRef.current?.hidePopover();
    } else if (event.key === " " && event.target instanceof HTMLAnchorElement) {
      // Links only react to Enter; menu items also take Space.
      event.preventDefault();
      event.target.click();
    }
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        className={styles.button}
        popoverTarget={menuId}
        aria-label={label}
        title={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onKeyDown={onButtonKeyDown}
      >
        {icon}
      </button>
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="menu"
        aria-label={label}
        className={styles.menu}
        onToggle={onToggle}
        onKeyDown={onMenuKeyDown}
        // Like native menus, the pointer moves the highlight, so hover and keyboard never show two items.
        onPointerMove={(event) => (event.target as Element).closest<HTMLElement>(ITEM)?.focus({ preventScroll: true })}
        onClick={(event) => {
          if ((event.target as Element).closest(ITEM)) menuRef.current?.hidePopover();
        }}
      >
        {children}
      </div>
    </>
  );
}

/** One row: a checkmark slot (filled on the current choice), an optional icon, and the label. */
export function MenuItemContent({ checked, icon, children }: { checked: boolean; icon?: ReactNode; children: ReactNode }) {
  return (
    <>
      <span className={styles.check}>{checked ? <CheckIcon /> : null}</span>
      {icon}
      <span>{children}</span>
    </>
  );
}

export const menuItemClass = styles.item;
