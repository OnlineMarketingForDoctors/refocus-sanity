import Link from 'next/link'

export default function NotFound() {
  return (
    <section className="section">
      <div className="wrap" style={{ paddingBlock: '160px 80px', textAlign: 'center' }}>
        <p className="kicker">Page not found</p>
        <h1>We can’t find that page</h1>
        <p className="lede">It may have moved. Try the homepage or get in touch.</p>
        <div className="btn-row" style={{ justifyContent: 'center' }}>
          <Link className="btn btn-primary" href="/">
            Go to the homepage
          </Link>
          <Link className="btn btn-ghost" href="/contact/">
            Contact us
          </Link>
        </div>
      </div>
    </section>
  )
}
