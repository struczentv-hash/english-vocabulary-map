import { Sparkles, BookMarked, PenLine } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categoryMeta, strength, type Category, type VocabType } from '@/lib/vocab'

/** Small SVG glyph matching the node shape used on the map. */
export function TypeGlyph({ type, className }: { type: VocabType; className?: string }) {
  const common = { fill: 'currentColor' }
  return (
    <svg viewBox="0 0 16 16" className={cn('size-3.5 shrink-0', className)} aria-hidden>
      {type === 'word' && <circle cx="8" cy="8" r="6" {...common} />}
      {type === 'phrase' && <rect x="2" y="3.5" width="12" height="9" rx="2.5" {...common} />}
      {type === 'phrasal-verb' && <path d="M8 2.2 14.2 13H1.8Z" strokeLinejoin="round" {...common} />}
      {type === 'idiom' && <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" {...common} />}
      {type === 'structure' && <path d="M4.5 2h7L15 8l-3.5 6h-7L1 8Z" {...common} />}
    </svg>
  )
}

export function CategoryLine({ category, className }: { category: Category; className?: string }) {
  const c = categoryMeta[category]
  return (
    <svg viewBox="0 0 28 8" className={cn('h-2 w-7 shrink-0', className)} aria-hidden>
      <line
        x1="2"
        y1="4"
        x2="26"
        y2="4"
        stroke={c.color}
        strokeWidth={category === 'morphological' ? 3.5 : 2.5}
        strokeLinecap="round"
        strokeDasharray={category === 'topical' ? '5 4' : undefined}
      />
    </svg>
  )
}

export function StrengthMeter({ confidence, color }: { confidence: number; color: string }) {
  const s = strength(confidence)
  const bars = s === 'strong' ? 3 : s === 'moderate' ? 2 : 1
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground"
      title={`Confidence ${Math.round(confidence * 100)}%`}
    >
      <span className="flex items-end gap-[2px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-[3px] rounded-sm"
            style={{ height: 5 + i * 3, background: i < bars ? color : '#d8cfbd' }}
          />
        ))}
      </span>
      <span className="capitalize">{s}</span>
    </span>
  )
}

export function SourceBadge({ source, className }: { source: 'deck' | 'ai' | 'manual'; className?: string }) {
  const map = {
    deck: { icon: BookMarked, label: 'From your deck', cls: 'bg-ink text-paper' },
    ai: { icon: Sparkles, label: 'AI analysis', cls: 'bg-highlight/15 text-[#8a5a00] ring-1 ring-highlight/40' },
    manual: { icon: PenLine, label: 'Manually set', cls: 'bg-sem/10 text-sem ring-1 ring-sem/30' },
  } as const
  const m = map[source]
  const Icon = m.icon
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
        m.cls,
        className,
      )}
    >
      <Icon className="size-3" />
      {m.label}
    </span>
  )
}
