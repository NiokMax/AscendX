import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';

export const EDITORIAL_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function ScrollProgressBar({ disabled = false }: { disabled?: boolean }) {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  if (disabled || prefersReduced) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2px] z-50 origin-left pointer-events-none"
      style={{
        scaleX,
        background: 'linear-gradient(90deg, #ff87b2 0%, #ffb3cf 50%, #b8a4ff 100%)',
        boxShadow: '0 0 10px rgba(255, 135, 178, 0.65)',
      }}
    />
  );
}

interface ScrollRevealProps {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  disabled?: boolean;
}

export function ScrollReveal({
  children,
  delay = 0,
  y = 22,
  className = '',
  disabled = false,
}: ScrollRevealProps) {
  const prefersReduced = useReducedMotion();
  if (disabled || prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some', margin: '0px 0px 120px 0px' }}
      transition={{ duration: 0.52, delay, ease: EDITORIAL_EASE }}
      className={className}
    >
      {children}
    </motion.div>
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

  const y = useTransform(scrollYProgress, [0, 1], ['0%', '16%']);
  const scale = useTransform(scrollYProgress, [0, 1], [1.04, 1.12]);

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
  maxTilt = 9,
  glareColor = 'rgba(255, 165, 206, 0.28)',
  disabled = false,
}: TiltCardProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);

  const rawX = useMotionValue(0.5);
  const rawY = useMotionValue(0.5);
  const hoverOpacity = useMotionValue(0);

  const springCfg = { stiffness: 260, damping: 22, mass: 0.6 };
  const smoothX = useSpring(rawX, springCfg);
  const smoothY = useSpring(rawY, springCfg);
  const smoothOpacity = useSpring(hoverOpacity, { stiffness: 200, damping: 24 });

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
  { left: '8%', size: 12, duration: 13, delay: 0, drift: -36 },
  { left: '21%', size: 9, duration: 16, delay: 2.2, drift: 28 },
  { left: '36%', size: 14, duration: 14.5, delay: 4.5, drift: -42 },
  { left: '54%', size: 10, duration: 18, delay: 1.4, drift: -25 },
  { left: '68%', size: 13, duration: 15, delay: 5.8, drift: 32 },
  { left: '79%', size: 11, duration: 12.5, delay: 3.1, drift: -48 },
  { left: '91%', size: 9, duration: 17, delay: 6.7, drift: -30 },
  { left: '45%', size: 8, duration: 19, delay: 8.2, drift: 22 },
  { left: '14%', size: 10, duration: 15.5, delay: 7.1, drift: -20 },
  { left: '86%', size: 13, duration: 13.8, delay: 0.9, drift: -40 },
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
            opacity: [0, 0.72, 0.62, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'linear',
          }}
          style={{ position: 'absolute', left: p.left, top: -18 }}
        >
          <path
            d="M10 1C13.5 4.2 16.8 8.2 15.2 13.5C13.8 17.8 9.2 19 6.5 16.8C3.2 14.2 3.8 8.4 7.4 4.2C8.2 3.1 9.1 2 10 1Z"
            fill={idx % 2 === 0 ? '#ff99bf' : '#ffc6dc'}
            fillOpacity="0.85"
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

  const ringX = useSpring(mouseX, { stiffness: 320, damping: 28, mass: 0.4 });
  const ringY = useSpring(mouseY, { stiffness: 320, damping: 28, mass: 0.4 });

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
        scale: hoveringInteractive ? 1.55 : 1,
      }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      <div
        className={`w-7 h-7 rounded-full border transition-colors duration-150 ${
          hoveringInteractive
            ? 'border-[#ff87b2]/85 bg-[#ff87b2]/10 shadow-[0_0_16px_rgba(255,135,178,0.4)]'
            : 'border-[#ff87b2]/45 bg-transparent'
        }`}
      />
    </motion.div>
  );
}
