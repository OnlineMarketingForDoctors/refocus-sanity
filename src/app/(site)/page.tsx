import { RoutePage, routeMetadata } from '@/components/RoutePage'

export const revalidate = 60

export const generateMetadata = () => routeMetadata([])

export default function Home() {
  return <RoutePage segments={[]} />
}
