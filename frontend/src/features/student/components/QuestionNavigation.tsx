import { useState, type PropsWithChildren } from 'react'

/** Presentation state only: resizing never remounts the attempt or its answers. */
export function QuestionNavigation({ count, children }: PropsWithChildren<{ count: number }>) {
 const [open, setOpen] = useState(() => window.matchMedia?.('(min-width: 1280px)').matches ?? true)
 return <aside className="min-w-0"><details open={open} onToggle={event=>setOpen(event.currentTarget.open)} className="rounded-2xl border border-slate-200 bg-white p-4">
  <summary className="min-h-11 cursor-pointer py-2 font-semibold">Điều hướng {count} câu</summary>
  <p className="my-3 text-sm text-slate-600">Xanh: đã lưu đáp án · Vàng: đang/chưa lưu · Viền đậm: câu hiện tại</p>
  <nav aria-label="Điều hướng câu hỏi" className="grid max-h-64 grid-cols-[repeat(auto-fit,minmax(44px,1fr))] gap-2 overflow-y-auto overscroll-contain p-1 xl:max-h-[60vh]">{children}</nav>
 </details></aside>
}
