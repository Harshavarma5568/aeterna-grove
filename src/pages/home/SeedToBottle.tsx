import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';

const STEPS = [
  { n: '01', t: 'Sorted', d: 'Groundnuts, sesame and copra are hand-sorted. Broken, damp and stone-flecked seeds are set aside.' },
  { n: '02', t: 'Sun-dried', d: 'Seeds rest in the open air until they reach the right dryness, so the oil stays clear and keeps its aroma.' },
  { n: '03', t: 'Cold-pressed', d: 'A slow wooden press turns at low speed. Heat stays under 45°C, so nutrients and flavour stay in the oil.' },
  { n: '04', t: 'Bottled', d: 'The oil settles, is filtered once through cotton, and is poured into glass-clear bottles by hand.' },
];

const SKIN = '#C98F63';

function Worker({ arm, arm2 }: { arm: string; arm2?: string }) {
  return (
    <g>
      <rect x="168" y="270" width="26" height="110" rx="8" fill="#5b3a22" /><rect x="206" y="270" width="26" height="110" rx="8" fill="#5b3a22" />
      <rect x="150" y="160" width="100" height="120" rx="22" fill="#F8F4E9" />
      <path d="M168 190h64v100a8 8 0 0 1-8 8h-48a8 8 0 0 1-8-8Z" fill="#073D2B" stroke="#F8F4E9" strokeWidth="3" />
      <path d="M200 222c7 10 9 16 0 24-9-8-7-14 0-24Z" fill="#E6B94F" />
      <path d={arm2 ?? 'M158 190 Q142 235 164 262'} stroke={SKIN} strokeWidth="15" fill="none" strokeLinecap="round" />
      <path d={arm} stroke={SKIN} strokeWidth="15" fill="none" strokeLinecap="round" />
      <rect x="190" y="150" width="20" height="16" fill={SKIN} />
      <circle cx="200" cy="124" r="32" fill={SKIN} />
      <path d="M168 118c4-26 60-26 64 0Z" fill="#2a1a10" />
      <rect x="166" y="106" width="68" height="11" rx="4" fill="#E6B94F" />
      <circle cx="188" cy="130" r="2.8" fill="#2a1a10" /><circle cx="212" cy="130" r="2.8" fill="#2a1a10" />
      <path d="M192 142q8 6 16 0" stroke="#2a1a10" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Scene({ step }: { step: number }) {
  if (step === 0) return (
    <g>
      <Worker arm="M244 192 Q300 200 340 236" />
      <ellipse cx="352" cy="250" rx="52" ry="16" fill="#B78445" />
      <path d="M300 250c4 28 100 28 104 0Z" fill="#9a6a33" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <motion.circle key={i} cx={322 + i * 10} cy={244 + (i % 2) * 4} r="5" fill="#E6B94F" initial={{ y: -30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.08 }} />)}
      <ellipse cx="500" cy="330" rx="40" ry="52" fill="#D9A441" /><rect x="466" y="280" width="68" height="10" rx="5" fill="#B78445" />
    </g>
  );
  if (step === 1) return (
    <g>
      <motion.g animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 30, ease: 'linear' }} style={{ originX: '470px', originY: '80px' }}>
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x="466" y="20" width="8" height="22" rx="4" fill="#F2D78F" transform={`rotate(${i * 36} 470 80)`} />)}
      </motion.g>
      <circle cx="470" cy="80" r="26" fill="#E6B94F" />
      <Worker arm="M244 192 Q290 215 330 280" />
      <rect x="320" y="296" width="200" height="14" rx="6" fill="#8a5a2b" />
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={338 + i * 13} cy={290 - (i % 3) * 3} r="5" fill="#E6B94F" />)}
      <line x1="330" y1="282" x2="330" y2="360" stroke="#8a5a2b" strokeWidth="6" />
    </g>
  );
  if (step === 2) return (
    <g>
      <motion.g animate={{ rotate: [-6, 8, -6] }} transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut' }} style={{ originX: '420px', originY: '170px' }}>
        <line x1="250" y1="190" x2="560" y2="150" stroke="#E8E2D0" strokeWidth="10" strokeLinecap="round" />
      </motion.g>
      <Worker arm="M244 192 Q300 190 350 175" />
      <rect x="400" y="170" width="70" height="170" rx="6" fill="#E8E2D0" /><rect x="410" y="250" width="50" height="60" fill="#E6B94F" opacity=".7" />
      <rect x="390" y="340" width="150" height="14" rx="6" fill="#E8E2D0" />
      <motion.path
  d="M505 354v28"
  stroke="#E6B94F"
  strokeWidth="5"
  strokeLinecap="round"
  initial={{ opacity: 0.3 }}
  animate={{ opacity: [0.3, 1] }}
  transition={{
    repeat: Infinity,
    repeatType: 'reverse',
    duration: 1.8,
  }}
/>
      <path d="M485 384h50l-6 20h-38Z" fill="#B78445" />
    </g>
  );
  return (
    <g>
      <rect x="350" y="340" width="160" height="12" rx="5" fill="#B78445" /><rect x="360" y="352" width="10" height="50" fill="#B78445" /><rect x="490" y="352" width="10" height="50" fill="#B78445" />
      <path d="M418 262h26v18c0 8 14 10 14 30v28a8 8 0 0 1-8 8h-38a8 8 0 0 1-8-8v-28c0-20 14-22 14-30Z" fill="#d9ead8" stroke="#F8F4E9" strokeWidth="3" />
      <motion.rect x="414" y="320" width="34" height="18" rx="4" fill="#E6B94F" animate={{ height: [4, 18], y: [334, 320] }} transition={{ repeat: Infinity, duration: 2.4 }} />
      <Worker arm="M244 192 Q300 120 340 128" />
      <path d="M326 108h44l-4 40h-36Z" fill="#F2D78F" stroke="#F8F4E9" strokeWidth="3" />
      <motion.path
  d="M368 134 Q396 190 432 262"
  stroke="#E6B94F"
  strokeWidth="5"
  fill="none"
  strokeLinecap="round"
  strokeDasharray="8 6"
  initial={{ opacity: 0.3 }}
  animate={{ opacity: [0.3, 1] }}
  transition={{
    repeat: Infinity,
    repeatType: 'reverse',
    duration: 1.4,
  }}
/>
    </g>
  );
}

export default function SeedToBottle() {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', (v) => setStep(Math.min(3, Math.floor(v * 4))));
  const s = STEPS[step];

  return (
    <section ref={ref} className="relative h-[420vh] bg-forest" aria-label="From seed to bottle">
      <div className="sticky top-0 grid h-screen overflow-hidden bg-gradient-to-b from-forest to-forest-deep">
        <div className="absolute left-1/2 top-1/2 h-[75vmin] w-[75vmin] -translate-x-1/2 -translate-y-1/2 rounded-full bg-organic/20 md:left-[68%]" />
        <div className="relative mx-auto grid w-full max-w-6xl content-center gap-6 px-6 pt-20 md:grid-cols-[1fr_1.3fr]">
          <div>
            <h2 className="text-5xl font-semibold leading-none text-cream md:text-7xl">From seed <em className="text-gold">to bottle.</em></h2>
            <AnimatePresence mode="wait">
              <motion.div key={step} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.35 }} className="mt-8">
                <p className="font-display text-6xl text-gold/40">{s.n}</p>
                <h3 className="text-4xl font-semibold text-cream">{s.t}</h3>
                <p className="mt-2 max-w-sm text-cream/75">{s.d}</p>
              </motion.div>
            </AnimatePresence>
          </div>
          <svg viewBox="0 0 600 420" className="max-h-[52vh] w-full" role="img" aria-label={`Step ${s.n}: ${s.t}`}>
            <AnimatePresence mode="wait">
              <motion.g key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.4 }}>
                <Scene step={step} />
              </motion.g>
            </AnimatePresence>
          </svg>
        </div>
        <div className="absolute inset-x-6 bottom-8 mx-auto max-w-4xl">
          <div className="relative h-1 rounded-full bg-cream/15">
            <motion.div className="absolute inset-y-0 left-0 origin-left rounded-full bg-gold" style={{ scaleX: scrollYProgress, width: '100%' }} />
          </div>
          <div className="mt-3 flex justify-between text-xs text-cream/70">
            {STEPS.map((x, i) => <span key={x.n} className={i <= step ? 'font-semibold text-gold' : ''}>{x.t}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
