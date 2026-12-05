import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

export default function QrCode({ value, size = 200, filename = 'qr-code', download = true }: { value: string; size?: number; filename?: string; download?: boolean }) {
  const [src, setSrc] = useState('');
  const [err, setErr] = useState(false);
  useEffect(() => {
    let live = true;
    import('qrcode').then((m) => { const lib = (m as unknown as { default?: typeof m }).default ?? m; return lib.toDataURL(value, { width: size * 2, margin: 1, color: { dark: '#073D2B', light: '#FFFFFF' } }); })
      .then((d) => { if (live) { setSrc(d); setErr(false); } })
      .catch(() => live && setErr(true));
    return () => { live = false; };
  }, [value, size]);
  if (err) return <p className="text-sm text-red-700">Could not generate the QR code.</p>;
  return (
    <div className="inline-flex flex-col items-center gap-2">
      <div className="grid place-items-center rounded-2xl border border-forest/10 bg-white p-2" style={{ width: size + 16, height: size + 16 }}>
        {src ? <img src={src} alt={`QR code for ${value}`} width={size} height={size} /> : <span className="text-xs text-charcoal/50">Generating…</span>}
      </div>
      {download && src && <a href={src} download={`${filename}.png`} className="btn-ghost !border-forest/25 !px-4 !py-2 text-xs text-forest"><Download size={14} />Download PNG</a>}
    </div>
  );
}
