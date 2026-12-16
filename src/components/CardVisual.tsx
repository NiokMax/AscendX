import { useState } from 'react';
import { RARITY_TIERS, type CardDefinition } from '../data/ascendxData';
import { TiltCard } from './MotionPrimitives';
import { useAscendX } from '../context/AscendXContext';

interface CardVisualProps {
  card: CardDefinition;
  finish?: string;
  compact?: boolean;
  portraitOnly?: boolean;
  interactive?: boolean;
  className?: string;
  onClick?: () => void;
}

const FINISH_SHEEN_STYLES: Record<string, { barColor: string; sheen: string }> = {
  'Sakura Bloom': {
    barColor: '#e882a6',
    sheen: 'linear-gradient(125deg, transparent 28%, rgba(232,130,166,0.16) 48%, transparent 68%)',
  },
  Holographic: {
    barColor: '#9ab6ff',
    sheen:
      'linear-gradient(122deg, transparent 20%, rgba(145,195,255,0.14) 42%, rgba(232,130,166,0.12) 54%, transparent 74%)',
  },
  Prismatic: {
    barColor: '#d9c6ff',
    sheen:
      'linear-gradient(122deg, transparent 20%, rgba(196,178,255,0.16) 45%, rgba(235,205,140,0.13) 58%, transparent 78%)',
  },
  'Divine Gold': {
    barColor: '#e5c17b',
    sheen: 'linear-gradient(130deg, transparent 24%, rgba(229,193,123,0.18) 50%, transparent 72%)',
  },
  Singularity: {
    barColor: '#f0cc85',
    sheen: 'linear-gradient(130deg, transparent 24%, rgba(240,204,133,0.18) 50%, transparent 72%)',
  },
  Shiny: {
    barColor: '#e8d29c',
    sheen: 'linear-gradient(132deg, transparent 26%, rgba(255,245,214,0.16) 50%, transparent 72%)',
  },
  Eclipse: {
    barColor: '#a796eb',
    sheen: 'linear-gradient(135deg, transparent 28%, rgba(167,150,235,0.16) 52%, transparent 74%)',
  },
  Celestial: {
    barColor: '#b7a8f2',
    sheen: 'linear-gradient(135deg, transparent 28%, rgba(183,168,242,0.16) 52%, transparent 74%)',
  },
  'Frozen Soul': {
    barColor: '#7bc6e6',
    sheen: 'linear-gradient(128deg, transparent 25%, rgba(123,198,230,0.16) 50%, transparent 74%)',
  },
  Shadow: {
    barColor: '#d95b77',
    sheen: 'linear-gradient(180deg, rgba(217,91,119,0.12) 0%, transparent 45%, rgba(8,9,13,0.28) 100%)',
  },
  Manga: {
    barColor: '#e2e5ef',
    sheen: 'linear-gradient(145deg, transparent 26%, rgba(235,238,247,0.14) 50%, transparent 72%)',
  },
};

export function CardVisual({
  card,
  finish,
  compact = false,
  portraitOnly = false,
  interactive = false,
  className = '',
  onClick,
}: CardVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const { reduceMotion } = useAscendX();
  const tier = RARITY_TIERS[card.tier] ?? RARITY_TIERS[0];
  const [bgA, accentA] = card.palette;

  const isSpecialFinish = Boolean(finish && finish !== 'Standard');
  const finishMeta = isSpecialFinish && finish ? FINISH_SHEEN_STYLES[finish] : undefined;
  const useOfficialPreFramed = Boolean(card.image && !imgFailed && card.isPreFramed);
  const topEdgeColor = finishMeta?.barColor ?? tier.color;

  const cardBody = (
    <div
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`relative ${portraitOnly ? 'aspect-square rounded-[8px]' : 'aspect-[2/3] rounded-[14px]'} overflow-hidden select-none ${
        useOfficialPreFramed ? 'bg-transparent' : 'border bg-[#0c0d12]'
      } transition-transform duration-300 ${
        onClick
          ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#eb6f98]'
          : ''
      } ${isSpecialFinish && !reduceMotion ? 'ax-foil-sheen' : ''} ${className}`}
      style={
        useOfficialPreFramed
          ? {
              filter: isSpecialFinish
                ? `drop-shadow(0 16px 26px rgba(0, 0, 0, 0.84)) drop-shadow(0 0 12px ${topEdgeColor}45)`
                : 'drop-shadow(0 16px 26px rgba(0, 0, 0, 0.82))',
            }
          : {
              borderColor: isSpecialFinish ? `${topEdgeColor}99` : 'rgba(255, 255, 255, 0.14)',
              boxShadow:
                '0 14px 28px -18px rgba(0, 0, 0, 0.92), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
            }
      }
    >
      {/* Precision 2px top bar only for fallback synthetic cards */}
      {!useOfficialPreFramed && !portraitOnly && (
        <div
          className="absolute inset-x-0 top-0 h-[2px] z-20 pointer-events-none"
          style={{ backgroundColor: topEdgeColor }}
        />
      )}

      {card.image && !imgFailed ? (
        <img
          src={card.image}
          alt={`${card.name} — ${card.title}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full ${
            portraitOnly
              ? 'object-cover object-[50%_22%] scale-[1.52]'
              : 'object-contain object-center'
          } transition-transform duration-500 ${!portraitOnly ? 'group-hover:scale-[1.025]' : ''}`}
        />
      ) : (
        <div
          className="absolute inset-0 flex flex-col items-center justify-center p-4"
          style={{ backgroundColor: bgA || '#101219' }}
        >
          <svg viewBox="0 0 180 220" className="w-full h-full opacity-90" aria-hidden="true">
            <rect
              x="14"
              y="14"
              width="152"
              height="192"
              rx="4"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
            <line
              x1="14"
              y1="44"
              x2="166"
              y2="44"
              stroke={accentA}
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <text
              x="90"
              y="112"
              textAnchor="middle"
              fill="#f3f4f8"
              fontFamily="Barlow, sans-serif"
              fontWeight="800"
              fontSize="44"
              letterSpacing="2"
            >
              {card.name.slice(0, 2).toUpperCase()}
            </text>
          </svg>
        </div>
      )}

      {/* Subtle directional metallic sheen for special finishes (clipped to cardstock shape, never covers top badges) */}
      {finishMeta && !portraitOnly && (
        <div
          className="absolute inset-[1.5%] rounded-[12px] pointer-events-none z-10"
          style={{ background: finishMeta.sheen }}
        />
      )}

      {/* Fallback plate only if artwork failed to load */}
      {!useOfficialPreFramed && !portraitOnly && (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0c10]/96 via-[#0b0c10]/35 to-transparent pointer-events-none" />
          <div
            className={`absolute inset-x-0 bottom-0 z-20 border-t border-white/10 bg-[#0b0c10]/85 ${
              compact ? 'p-2.5' : 'p-3.5'
            } text-left`}
          >
            <div className="flex items-center justify-between gap-2 font-mono-num text-[10px] font-bold tracking-[0.12em] uppercase">
              <span style={{ color: tier.color }}>{tier.name}</span>
              {isSpecialFinish && <span className="text-[#e5c17b] truncate">{finish}</span>}
            </div>
            <p
              className={`font-display text-white leading-none mt-1 ${
                compact ? 'text-lg' : 'text-2xl'
              }`}
            >
              {card.name}
            </p>
            {!compact && (
              <p className="text-xs text-[#9ea3b2] mt-1 truncate">
                {card.title} · {card.edition}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );

  if (!interactive) return cardBody;

  return (
    <TiltCard
      maxTilt={8}
      glareColor="rgba(255,255,255,0.14)"
      disabled={reduceMotion}
      className="rounded-[14px]"
    >
      {cardBody}
    </TiltCard>
  );
}
