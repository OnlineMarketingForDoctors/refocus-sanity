import type { RoutedDoc } from '@/sanity/types'

/** Blog post template. Built in the blog step; posts are migrated later. */
export function PostTemplate({ doc }: { doc: RoutedDoc }) {
  return (
    <article className="section">
      <div className="wrap">
        <h1>{doc.title}</h1>
      </div>
    </article>
  )
}
