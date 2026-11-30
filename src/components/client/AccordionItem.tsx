'use client'

import { useState } from 'react'

export function AccordionItem({ question, children }: { question: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`acc-item${open ? ' is-open' : ''}`}>
      <h3>
        <button className="acc-btn" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
          {question}
          <span className="pm" aria-hidden="true" />
        </button>
      </h3>
      <div className="acc-panel">
        <div>{children}</div>
      </div>
    </div>
  )
}
