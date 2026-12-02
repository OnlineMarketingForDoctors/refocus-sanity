import Link from 'next/link'

export type Crumb = { name: string; path: string }

/** The breadcrumb trail in small type at the bottom of a page hero. The last step is the current page. */
export function Breadcrumbs({ crumbs }: { crumbs?: Crumb[] }) {
  if (!crumbs?.length) return null
  return (
    <nav className="pg-crumbs" aria-label="Breadcrumb">
      <ol>
        {crumbs.map((c, i) => (
          <li key={c.path}>
            {i < crumbs.length - 1 ? <Link href={c.path}>{c.name}</Link> : <span aria-current="page">{c.name}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
