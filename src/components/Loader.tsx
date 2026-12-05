import LeafMark from './LeafMark';

export default function Loader() {
  return (
    <div className="grid min-h-[60vh] place-items-center" role="status" aria-label="Loading">
      <div className="flex flex-col items-center gap-3"><div className="animate-drift"><LeafMark size={64} /></div><p className="font-display text-xl text-forest">Pressing fresh pages…</p></div>
    </div>
  );
}
