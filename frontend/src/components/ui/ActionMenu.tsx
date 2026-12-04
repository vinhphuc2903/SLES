import {createPortal} from 'react-dom'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { MoreHorizontal } from 'lucide-react'
import { Button } from './Button'

/** Disclosure menu: native button/link semantics, with optional arrow-key navigation.
 * Keep children mounted so confirmations, mutation locks and error feedback survive.
 */
export function ActionMenu({ children, label }: { children: ReactNode; label: string }) {
  const id = useId(), trigger = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const items = () => [...(panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]') ?? [])].filter(el => el.getClientRects().length)
  function close(restore = false) { setOpen(false); if (restore) trigger.current?.focus() }
  function show(last = false) {
    const box = trigger.current!.getBoundingClientRect(), el = panel.current!
    const width = Math.min(248, innerWidth - 24), height = Math.min(320, innerHeight - 24)
    el.style.width = `${width}px`; el.style.maxHeight = `${height}px`
    el.style.left = `${Math.max(12, Math.min(box.right - width, innerWidth - width - 12))}px`
    el.style.top = `${Math.max(12, Math.min(box.bottom + 4, innerHeight - height - 12))}px`
    setOpen(true)
    requestAnimationFrame(() => { if(!el.hidden)(last ? items().at(-1) : items()[0])?.focus() })
  }
  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      const target = event.target as HTMLElement
      if (!panel.current?.contains(target) && !trigger.current?.contains(target) && !target.closest('[role="dialog"]')) { setOpen(false) }
    }
    const resize = () => { setOpen(false); trigger.current?.focus() }
    document.addEventListener('pointerdown', outside); window.addEventListener('resize', resize)
    return () => { document.removeEventListener('pointerdown', outside); window.removeEventListener('resize', resize) }
  }, [open])
  function keys(event: KeyboardEvent<HTMLDivElement>) {
    // Portalled confirmation events must retain their own Escape/Tab handling.
    if (!panel.current?.contains(event.target as Node)) return
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); return }
    const controls = items(), index = controls.indexOf(document.activeElement as HTMLElement)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? controls.length - 1 : event.key === 'ArrowDown' ? (index + 1) % controls.length : event.key === 'ArrowUp' ? (index - 1 + controls.length) % controls.length : null
    if (next !== null) { event.preventDefault(); controls[next]?.focus() }
  }
  return <div className="row-action-menu">
    <Button ref={trigger} size="sm" variant="ghost" className="row-action-trigger" aria-label={label} aria-expanded={open} aria-controls={id}
      onClick={() => open ? close(true) : show()} onKeyDown={e => { if(e.key==='Escape'){e.preventDefault();close(true);return} if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(e.key === 'ArrowUp') } }}><MoreHorizontal aria-hidden="true" /></Button>
    {createPortal(<div id={id} ref={panel} hidden={!open} style={{display:open?undefined:'none'}} role="group" aria-label={label} className="row-action-panel" onKeyDown={keys}
      onBlur={e => { const next = e.relatedTarget as HTMLElement | null; if (next && !panel.current?.contains(next) && next !== trigger.current && !next.closest('[role="dialog"]')) close() }}>{children}</div>,document.body)}
  </div>
}
