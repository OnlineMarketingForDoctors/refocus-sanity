import { RoutePage, routeMetadata } from '@/components/RoutePage'
import { getPaths } from '@/sanity/lib/data'

export const revalidate = 60
export const dynamicParams = true

export async function generateStaticParams() {
  const paths = await getPaths()
  return paths
    .map((p) => p.path.split('/').filter(Boolean))
    .filter((segments) => segments.length > 0)
    .map((path) => ({ path }))
}

type Props = { params: Promise<{ path: string[] }> }

export async function generateMetadata({ params }: Props) {
  return routeMetadata((await params).path)
}

export default async function Page({ params }: Props) {
  return <RoutePage segments={(await params).path} />
}
