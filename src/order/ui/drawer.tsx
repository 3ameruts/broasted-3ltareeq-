import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Drawer as V } from 'vaul';
import { X } from 'lucide-react';
import { cn } from './cn';
import { inAppBrowser } from './browser';

type SheetProps = { open: boolean; onOpenChange: (o: boolean) => void; title: string; children: ReactNode; footer?: ReactNode; className?: string };
const panel = 'fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92vh] max-h-[92dvh] max-w-lg flex-col rounded-t-[28px] bg-paper outline-none';

// shadcn/ui-style bottom sheet (vaul): swipe down or tap outside to close.
// In-app browsers (Messenger, Facebook, Instagram…) get a plain sheet with no gesture or page-lock tricks:
// vaul's touch handling and body locking can leave the page frozen in those WebViews.
export function Sheet(p: SheetProps) {
  return inAppBrowser ? <PlainSheet {...p} /> : <VaulSheet {...p} />;
}

function VaulSheet({ open, onOpenChange, title, children, footer, className }: SheetProps) {
  return (
    <V.Root open={open} onOpenChange={onOpenChange} repositionInputs={false}>
      <V.Portal>
        <V.Overlay className="fixed inset-0 z-40 bg-ink/50" />
        <V.Content dir="rtl" className={cn(panel, className)}>
          <div className="mx-auto mt-3 h-1.5 w-12 shrink-0 rounded-full bg-ink/20" aria-hidden />
          <div className="flex items-center justify-between gap-3 px-5 pt-2 pb-1">
            <V.Title className="font-display text-2xl leading-tight text-ink">{title}</V.Title>
            <V.Close asChild>
              <button className="grid size-11 place-items-center rounded-full bg-ink/5 text-ink" aria-label="سكّر"><X size={20} /></button>
            </V.Close>
          </div>
          <V.Description className="sr-only">{title}</V.Description>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">{children}</div>
          {footer && <div className="pb-safe border-t border-line bg-paper px-5 pt-3">{footer}</div>}
        </V.Content>
      </V.Portal>
    </V.Root>
  );
}

// open sheets, so the page behind stays still only while one is showing
let openCount = 0;
function PlainSheet({ open, onOpenChange, title, children, footer, className }: SheetProps) {
  const id = useId();
  const close = useRef(onOpenChange);
  close.current = onOpenChange;
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    if (openCount++ === 0) html.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close.current(false); };
    addEventListener('keydown', onKey);
    return () => { removeEventListener('keydown', onKey); if (--openCount === 0) html.style.overflow = ''; };
  }, [open]);
  if (!open) return null;
  return createPortal(
    <>
      <div className="fixed inset-0 z-40 bg-ink/50" onClick={() => onOpenChange(false)} aria-hidden />
      <div role="dialog" aria-modal="true" aria-labelledby={id} dir="rtl" className={cn(panel, 'animate-[sheet-up_0.25s_ease-out]', className)}>
        <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-1">
          <h2 id={id} className="font-display text-2xl leading-tight text-ink">{title}</h2>
          <button type="button" onClick={() => onOpenChange(false)} className="grid size-11 shrink-0 place-items-center rounded-full bg-ink/5 text-ink" aria-label="سكّر"><X size={20} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 [-webkit-overflow-scrolling:touch]">{children}</div>
        {footer && <div className="pb-safe border-t border-line bg-paper px-5 pt-3">{footer}</div>}
      </div>
    </>,
    document.body,
  );
}
