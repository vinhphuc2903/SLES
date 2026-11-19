import type { ReactNode } from 'react'

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: string; actions?: ReactNode }) {
  return <div className="flex flex-col justify-between gap-4 [overflow-wrap:anywhere] sm:flex-row sm:items-end"><div className="min-w-0">{eyebrow && <p className="text-sm font-semibold text-brand-700">{eyebrow}</p>}<h1 className="mt-1 text-2xl font-bold sm:text-3xl tracking-tight text-slate-900">{title}</h1>{description && <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>}</div>{actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}</div>
}
