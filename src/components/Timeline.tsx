import type { TimelineEntry } from '@/domain/types';
import { prettyStatus } from './ui';

export default function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="relative ml-3 space-y-5 border-l-2 border-organic/30 pl-6">
      {[...entries].map((e, i, a) => (
        <li key={i} className="relative">
          <span className={`absolute -left-[33px] top-1 h-4 w-4 rounded-full border-2 border-white ${i === a.length - 1 ? 'bg-gold ring-4 ring-gold/25' : 'bg-organic'}`} />
          <p className="font-semibold text-forest">{prettyStatus(e.status)}</p>
          <p className="text-xs text-charcoal/55">{new Date(e.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}{e.by ? ` · ${e.by}` : ''}</p>
          {e.note && <p className="mt-0.5 text-sm text-charcoal/75">{e.note}</p>}
        </li>
      ))}
    </ol>
  );
}
