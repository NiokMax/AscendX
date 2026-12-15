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
  const [bgA, accentA, accentB] = card.palette;

  const isSpecialFinish = Boolean(finish && finish !== 'Standard');
  const useOfficialPreFramed = Boolean(card.image && !imgFailed && card.isPreFramed);

  const finishOverlay =
    finish === 'Sakura Bloom'
      ? 'radial-gradient(circle at 22% 18%, rgba(255,153,191,0.34), transparent 52%)'
      : finish === 'Holographic' || finish === 'Prismatic'
        ? 'linear-gradient(125deg, rgba(131,189,255,0.22), rgba(255,135,178,0.22), rgba(255,247,188,0.22))'
        : finish === 'Divine Gold' || finish === 'Singularity' || finish === 'Shiny'
          ? 'linear-gradient(135deg, rgba(255,236,197,0.28), transparent 58%)'
          : finish === 'Eclipse' || finish === 'Celestial'
            ? 'radial-gradient(circle at 75% 22%, rgba(184,164,255,0.34), transparent 54%)'
            : finish === 'Frozen Soul'
              ? 'radial-gradient(circle at 30% 25%, rgba(150,229,255,0.32), transparent 56%)'
              : finish === 'Shadow'
                ? 'linear-gradient(180deg, rgba(255,93,126,0.22), rgba(16,13,25,0.34))'
                : finish === 'Manga'
                  ? 'linear-gradient(160deg, rgba(243,240,255,0.22), transparent 62%)'
                  : undefined;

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
      className={`relative ${portraitOnly ? 'aspect-square' : 'aspect-[2/3]'} rounded-xl overflow-hidden select-none border transition-all duration-300 ${
        onClick ? 'cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff82b0]' : ''
      } ${
        isSpecialFinish && !reduceMotion ? 'ax-foil-sheen' : ''
      } ${className}`}
      style={{
        borderColor: isSpecialFinish ? `${tier.color}aa` : `${tier.color}55`,
        background: `radial-gradient(circle at 70% 25%, ${accentA}38, ${bgA} 68%, #0c0a12 100%)`,
        boxShadow: isSpecialFinish
          ? `0 18px 36px -16px ${tier.color}55, inset 0 1px 0 rgba(255,255,255,0.24)`
          : '0 16px 30px -18px rgba(0,0,0,0.9), inset 0 1px 0 rgba(255,255,255,0.12)',
      }}
    >
      {card.image && !imgFailed ? (
        <img
          src={card.image}
          alt={`${card.name} — ${card.title}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={`absolute inset-0 w-full h-full ${
            portraitOnly ? 'object-cover object-top scale-[1.22]' : 'object-cover object-center'
          } transition-transform duration-500 ${
            !portraitOnly ? 'group-hover:scale-[1.03]' : ''
          }`}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center p-4">
          <svg viewBox="0 0 180 220" className="w-full h-full opacity-90" aria-hidden="true">
            <defs>
              <radialGradient id={`g-${card.id}`} cx="50%" cy="38%" r="55%">
                <stop offset="0%" stopColor={accentA} stopOpacity="0.65" />
                <stop offset="100%" stopColor={bgA} stopOpacity="0.08" />
              </radialGradient>
            </defs>
            <circle cx="90" cy="84" r="56" fill={`url(#g-${card.id})`} />
            <circle cx="90" cy="84" r="58" fill="none" stroke={accentB} strokeOpacity="0.4" strokeWidth="1.2" />
            <text
              x="90"
              y="96"
              textAnchor="middle"
              fill="#faf7ff"
              fontFamily="Barlow, sans-serif"
              fontStyle="italic"
              fontWeight="800"
              fontSize="44"
            >
              {card.name.slice(0, 2).toUpperCase()}
            </text>
          </svg>
        </div>
      )}

      {finishOverlay && (
        <div
          className="absolute inset-0 pointer-events-none mix-blend-screen"
          style={{ background: finishOverlay }}
        />
      )}

      {/* For official pre-framed AscendX cards, never stamp duplicate bottom text over the baked typography */}
      {useOfficialPreFramed && !portraitOnly && isSpecialFinish && (
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between pointer-events-none">
          <span
            className="px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider bg-[#100d19]/85 backdrop-blur-sm border text-[#ffecc5] truncate max-w-full shadow-md"
            style={{ borderColor: `${tier.color}88` }}
          >
            ✦ {finish}
          </span>
        </div>
      )}

      {/* Fallback text overlay only if image failed to load */}
      {!useOfficialPreFramed && !portraitOnly && (
        <>
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d0916]/95 via-[#0d0916]/32 to-transparent pointer-events-none" />
          <div className={`absolute inset-x-0 bottom-0 ${compact ? 'p-2.5' : 'p-3.5'} text-left`}>
            <div className="flex items-center justify-between gap-2 text-[10px] font-bold tracking-wider uppercase">
              <span style={{ color: tier.color }}>{tier.name}</span>
              {isSpecialFinish && <span className="text-[#ffecc5] truncate">{finish}</span>}
            </div>
            <p className={`font-display text-white leading-none mt-1 ${compact ? 'text-lg' : 'text-2xl'}`}>
              {card.name}
            </p>
            {!compact && (
              <p className="text-xs text-[#d4cfe1] mt-0.5 truncate">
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
      maxTilt={9}
      glareColor={`${tier.color}40`}
      disabled={reduceMotion}
      className="rounded-xl"
    >
      {cardBody}
    </TiltCard>
  );
}
