import { categoryColor } from '@/domain/config';
import type { Product } from '@/domain/types';

// Elegant placeholder bottle. Replace with real product photography by uploading an image in Admin → Products.
export default function ProductArt({ category, label = 'AETERNA GROVE', className = '' }: { category: string; label?: string; className?: string }) {
  const color = categoryColor(category);
  const id = `g-${category}`;
  return (
    <svg viewBox="0 0 160 220" className={className} role="img" aria-label={`${label} bottle`}>
      <defs>
        <linearGradient id={id} x1="0" x2="1"><stop offset="0" stopColor={color} stopOpacity=".78" /><stop offset=".5" stopColor={color} /><stop offset="1" stopColor={color} stopOpacity=".78" /></linearGradient>
        <linearGradient id={`${id}-shine`} x1="0" x2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".3" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx="80" cy="208" rx="52" ry="7" fill="rgba(3,39,29,.16)" />
      <rect x="66" y="10" width="28" height="16" rx="3" fill="#C9972F" />
      <path d="M69 26h22v22c0 12 28 16 28 44v104c0 6-4 10-10 10H51c-6 0-10-4-10-10V92c0-28 28-32 28-44Z" fill={`url(#${id})`} />
      <path d="M69 26h22v22c0 12 28 16 28 44v104c0 6-4 10-10 10H51c-6 0-10-4-10-10V92c0-28 28-32 28-44Z" fill={`url(#${id}-shine)`} />
      <rect x="48" y="104" width="64" height="70" rx="6" fill="#F8F4E9" />
      <path d="M80 114c5 7 7 11 0 17-7-6-5-10 0-17Z" fill="#13864B" />
      <rect x="56" y="138" width="48" height="3" rx="1.5" fill="#073D2B" /><rect x="62" y="146" width="36" height="3" rx="1.5" fill="#C9972F" />
      <rect x="58" y="156" width="44" height="2" rx="1" fill="#073D2B" opacity=".4" />
    </svg>
  );
}

export function ProductImage({ product, className = '' }: { product: Product; className?: string }) {
  if (product.image) return <img src={product.image} alt={product.name} className={`object-contain ${className}`} loading="lazy" />;
  return <ProductArt category={product.category} label={product.name} className={className} />;
}
