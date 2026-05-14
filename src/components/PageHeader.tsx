import type { ReactNode } from 'react'

type PageHeaderProps = {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}

export function PageHeader({ eyebrow, title, description, action }: PageHeaderProps) {
  return (
    <div className="mb-10 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow ? (
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-green-400">{eyebrow}</p>
        ) : null}
        <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-green-200/50">{description}</p>
        ) : null}
      </div>
      {action}
    </div>
  )
}
