'use client'

import { useState } from 'react'

/** Expandable step list (one open at a time). Panels are server-rendered and passed in. */
export function Steps({ items }: { items: { key: string; label?: string; title?: string; panel: React.ReactNode }[] }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <ol className="dx-steps" data-steps data-managed="">
      {items.map((it, k) => (
        <li key={it.key} className={`dx-step${open === k ? ' is-open' : ''}`}>
          <button className="dx-step-btn" type="button" aria-expanded={open === k} onClick={() => setOpen(open === k ? null : k)}>
            <span className="dx-step-n">{k + 1}</span>
            <span>
              <small>{it.label}</small>
              {it.title}
            </span>
            <span className="pm" aria-hidden="true" />
          </button>
          <div className="dx-step-panel">
            <div>{it.panel}</div>
          </div>
        </li>
      ))}
    </ol>
  )
}
