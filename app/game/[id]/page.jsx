import { GameDetails } from '../../components/Site';
export function generateStaticParams() { return Array.from({ length: 8 }, (_, i) => ({ id: String(i + 1) })); }
export default async function Game({ params }) { const { id } = await params; return <GameDetails id={id}/>; }
