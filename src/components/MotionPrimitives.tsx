import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { MEDIA_ASSETS } from '../data/ascendxData';

export const EDITORIAL_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function ScrollProgressBar({ disabled = false }: { disabled?: boolean }) {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 210,
    damping: 32,
    restDelta: 0.001,
  });

  if (disabled || prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-50 origin-left pointer-events-none"
      style={{
        scaleX,
        background: 'linear-gradient(90deg, #ff82b0 0%, #ffc2da 55%, #b6a4ff 100%)',
      }}
    />
  );
}

interface WebsitePreloaderProps {
  disabled?: boolean;
  onComplete?: () => void;
}

const PRELOADER_SESSION_KEY = 'ascendx_intro_seen_v2';

export function WebsitePreloader({ disabled = false, onComplete }: WebsitePreloaderProps) {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    if (disabled) return false;
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(PRELOADER_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!visible || disabled || prefersReduced) {
      if (visible) {
        setVisible(false);
        onComplete?.();
      }
      return;
    }

    const start = performance.now();
    const duration = 760;
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Smooth ease-out-quart progression
      const eased = 1 - Math.pow(1 - t, 4);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          try {
            window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
          } catch {
            // ignore storage errors
          }
          setVisible(false);
          onComplete?.();
        }, 160);
      }
    };

    rafId = requestAnimationFrame(tick);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        setVisible(false);
        onComplete?.();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
    };
  }, [disabled, onComplete, prefersReduced, visible]);

  if (disabled || prefersReduced) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-label="Loading AscendX"
          onClick={() => {
            try {
              window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
            } catch {
              // ignore
            }
            setVisible(false);
            onComplete?.();
          }}
          initial={{ y: '0%' }}
          exit={{ y: '-100%' }}
          transition={{ duration: 0.62, ease: EDITORIAL_EASE }}
          className="fixed inset-0 z-[80] bg-[#0a0810] flex flex-col justify-between p-7 sm:p-12 cursor-pointer select-none overflow-hidden"
        >
          {/* Subtle architectural top bar */}
          <div className="flex items-center justify-between text-[11px] font-mono-num text-[#9f95b5] tracking-wider">
            <span>ASCENDX STUDIO</span>
            <span>DISCORD RPG · MINECRAFT CLIENT</span>
          </div>

          {/* Center editorial reveal */}
          <div className="max-w-xl mx-auto w-full text-center space-y-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.45, ease: EDITORIAL_EASE }}
              className="inline-flex items-center gap-3.5"
            >
              <img
                src={MEDIA_ASSETS.logo}
                alt=""
                width={42}
                height={42}
                className="w-10 h-10 object-contain"
              />
              <span className="font-display text-4xl sm:text-6xl text-white tracking-tight leading-none">
                ASCEND<span className="text-[#ff82b0]">X</span>
              </span>
            </motion.div>

            <div className="overflow-hidden">
              <motion.p
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                transition={{ duration: 0.48, delay: 0.12, ease: EDITORIAL_EASE }}
                className="font-marker text-[#ff82b0] text-2xl sm:text-3xl -rotate-1"
              >
                Rise Above.
              </motion.p>
            </div>

            <div className="max-w-xs mx-auto pt-2 space-y-2">
              <div className="h-[2px] w-full bg-white/10 overflow-hidden rounded-full">
                <motion.div
                  className="h-full bg-[#ff82b0] origin-left"
                  style={{ scaleX: progress / 100 }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono-num text-[#8f84a8]">
                <span>PREPARING CANVAS</span>
                <span className="text-white">{String(progress).padStart(3, '0')}%</span>
              </div>
            </div>
          </div>

          {/* Bottom hint */}
          <div className="flex items-center justify-between text-[11px] text-[#7c7294]">
            <span>ascendx.mayurbg.in</span>
            <span>Click anywhere to skip</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
  distance?: number;
  className?: string;
  disabled?: boolean;
}

export function ScrollReveal({
  children,
  delay = 0,
  y,
  direction = 'up',
  distance = 24,
  className = '',
  disabled = false,
}: ScrollRevealProps) {
  const prefersReduced = useReducedMotion();
  if (disabled || prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const dist = y !== undefined ? y : distance;
  const initialOffset =
    direction === 'left'
      ? { x: -dist, y: 0 }
      : direction === 'right'
        ? { x: dist, y: 0 }
        : direction === 'down'
          ? { x: 0, y: -dist }
          : { x: 0, y: dist };

  return (
    <motion.div
      initial={{ opacity: 0, ...initialOffset }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 'some', margin: '0px 0px 90px 0px' }}
      transition={{ duration: 0.56, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function SlideReveal({
  children,
  from = 'left',
  delay = 0,
  distance = 36,
  className = '',
  disabled = false,
}: {
  children: React.ReactNode;
  from?: 'left' | 'right' | 'up' | 'down';
  delay?: number;
  distance?: number;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <ScrollReveal
      direction={from}
      delay={delay}
      distance={distance}
      className={className}
      disabled={disabled}
    >
      {children}
    </ScrollReveal>
  );
}

export function ScrollParallax({
  children,
  offset = 32,
  className = '',
  disabled = false,
}: {
  children: React.ReactNode;
  offset?: number;
  className?: string;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);

  if (disabled || prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y }} className="will-change-transform">
        {children}
      </motion.div>
    </div>
  );
}

export function MarqueeTrack({
  children,
  durationSec = 40,
  reverse = false,
  disabled = false,
  className = '',
}: {
  children: React.ReactNode;
  durationSec?: number;
  reverse?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  if (disabled || prefersReduced) {
    return (
      <div className={`overflow-x-auto ${className}`}>
        <div className="flex items-center gap-4 w-max">{children}</div>
      </div>
    );
  }

  return (
    <div
      className={`ax-marquee-root overflow-hidden relative [mask-image:linear-gradient(to_right,transparent,black_7%,black_93%,transparent)] ${className}`}
    >
      <div
        className={`ax-marquee-inner ${reverse ? 'ax-marquee-reverse' : ''}`}
        style={{ '--ax-marquee-duration': `${durationSec}s` } as React.CSSProperties}
      >
        <div className="flex items-center gap-4 pr-4 shrink-0">{children}</div>
        <div className="flex items-center gap-4 pr-4 shrink-0" aria-hidden="true">
          {children}
        </div>
      </div>
    </div>
  );
}

export function CountUpNumber({
  value,
  suffix = '',
  prefix = '',
  disabled = false,
  className = '',
}: {
  value: number;
  suffix?: string;
  prefix?: string;
  disabled?: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const isInView = useInView(ref, { once: true, amount: 'some' });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (disabled || prefersReduced || !isInView) {
      setDisplay(value);
      return;
    }

    const startVal = 0;
    const duration = 680;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (value - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [disabled, isInView, prefersReduced, value]);

  return (
    <span ref={ref} className={`font-mono-num ${className}`}>
      {prefix}
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

interface ParallaxHeroBackdropProps {
  imageUrl: string;
  opacityClass?: string;
  positionClass?: string;
  disabled?: boolean;
}

export function ParallaxHeroBackdrop({
  imageUrl,
  opacityClass = 'opacity-100',
  positionClass = 'bg-right lg:bg-center',
  disabled = false,
}: ParallaxHeroBackdropProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], ['0%', '18%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1.03, 1.12]);

  if (disabled || prefersReduced) {
    return (
      <div
        className={`absolute inset-0 bg-cover ${positionClass} ${opacityClass} pointer-events-none`}
        style={{ backgroundImage: `url(${imageUrl})` }}
        aria-hidden="true"
      />
    );
  }

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <motion.div
        style={{ y, scale, backgroundImage: `url(${imageUrl})` }}
        className={`absolute -inset-6 bg-cover ${positionClass} ${opacityClass} will-change-transform`}
      />
    </div>
  );
}

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glareColor?: string;
  disabled?: boolean;
}

export function TiltCard({
  children,
  className = '',
  maxTilt = 8,
  glareColor = 'rgba(255, 150, 194, 0.22)',
  disabled = false,
}: TiltCardProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);

  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);
  const hoverOpacity = useMotionValue(0);

  const springCfg = { stiffness: 280, damping: 24, mass: 0.55 };
  const smoothX = useSpring(rawX, springCfg);
  const smoothY = useSpring(rawY, springCfg);
  const smoothOpacity = useSpring(hoverOpacity, { stiffness: 220, damping: 26 });

  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);
  const glareX = useTransform(smoothX, [0, 1], ['0%', '100%']);
  const glareY = useTransform(smoothY, [0, 1], ['0%', '100%']);
  const glareBg = useMotionTemplate`radial-gradient(280px circle at ${glareX} ${glareY}, ${glareColor}, transparent 68%)`;

  if (disabled || prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    rawX.set(px);
    rawY.set(py);
    hoverOpacity.set(1);
  };

  const handlePointerLeave = () => {
    rawX.set(0.5);
    rawY.set(0.5);
    hoverOpacity.set(0);
  };

  return (
    <div style={{ perspective: 950 }} className={className}>
      <motion.div
        ref={ref}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
        }}
        className="relative w-full h-full will-change-transform"
      >
        {children}
        <motion.div
          aria-hidden="true"
          style={{ background: glareBg, opacity: smoothOpacity }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] mix-blend-screen z-20"
        />
      </motion.div>
    </div>
  );
}

const PETAL_SEEDS = [
  { left: '10%', size: 11, duration: 14, delay: 0, drift: -34 },
  { left: '26%', size: 9, duration: 17, delay: 2.4, drift: 26 },
  { left: '44%', size: 13, duration: 15, delay: 4.1, drift: -38 },
  { left: '63%', size: 10, duration: 18, delay: 1.5, drift: 28 },
  { left: '78%', size: 12, duration: 13.5, delay: 3.2, drift: -44 },
  { left: '91%', size: 9, duration: 16.5, delay: 5.9, drift: -26 },
];

export function SakuraPetals({ disabled = false }: { disabled?: boolean }) {
  const prefersReduced = useReducedMotion();
  if (disabled || prefersReduced) return null;

  return (
    <div
      className="absolute inset-0 overflow-hidden pointer-events-none z-[2]"
      aria-hidden="true"
    >
      {PETAL_SEEDS.map((p, idx) => (
        <motion.svg
          key={idx}
          width={p.size}
          height={p.size}
          viewBox="0 0 20 20"
          fill="none"
          initial={{ y: -24, x: 0, rotate: 0, opacity: 0 }}
          animate={{
            y: ['0%', '680px'],
            x: [0, p.drift, p.drift * 0.4],
            rotate: [0, 140, 290],
            opacity: [0, 0.65, 0.55, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{ position: 'absolute', left: p.left, top: -18 }}
          className="will-change-transform"
        >
          <path
            d="M10 1C13.5 4.2 16.8 8.2 15.2 13.5C13.8 17.8 9.2 19 6.5 16.8C3.2 14.2 3.8 8.4 7.4 4.2C8.2 3.1 9.1 2 10 1Z"
            fill={idx % 2 === 0 ? '#ff99bf' : '#ffc6dc'}
            fillOpacity="0.82"
          />
        </motion.svg>
      ))}
    </div>
  );
}

export function AmbientCursor({ enabled = true }: { enabled?: boolean }) {
  const prefersReduced = useReducedMotion();
  const [visible, setVisible] = useState(false);
  const [hoveringInteractive, setHoveringInteractive] = useState(false);
  const [isFinePointer, setIsFinePointer] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { stiffness: 340, damping: 28, mass: 0.35 });
  const ringY = useSpring(mouseY, { stiffness: 340, damping: 28, mass: 0.35 });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(pointer: fine)');
    setIsFinePointer(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsFinePointer(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (!enabled || prefersReduced || !isFinePointer) return;

    const handleMove = (e: PointerEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);
      const target = e.target as HTMLElement | null;
      const interactive = Boolean(
        target?.closest('a, button, input, select, textarea, [role="button"], [role="tab"]'),
      );
      setHoveringInteractive(interactive);
    };

    const handleLeave = () => setVisible(false);

    window.addEventListener('pointermove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled, isFinePointer, mouseX, mouseY, prefersReduced]);

  if (!enabled || prefersReduced || !isFinePointer) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 z-[60] pointer-events-none hidden md:block"
      style={{
        x: ringX,
        y: ringY,
        translateX: '-50%',
        translateY: '-50%',
      }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: hoveringInteractive ? 1.5 : 1,
      }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
    >
      <div
        className={`w-6 h-6 rounded-full border transition-colors duration-150 ${
          hoveringInteractive
            ? 'border-[#ff82b0]/85 bg-[#ff82b0]/10'
            : 'border-[#ff82b0]/40 bg-transparent'
        }`}
      />
    </motion.div>
  );
}
