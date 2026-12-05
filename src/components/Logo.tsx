import { Link } from 'react-router-dom';
import LeafMark from './LeafMark';

export default function Logo({ light = true }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Aeterna Grove home">
      <LeafMark size={34} />
      <span className={`font-display text-2xl font-semibold tracking-wide ${light ? 'text-cream' : 'text-forest'}`}>AETERNA GROVE</span>
    </Link>
  );
}
