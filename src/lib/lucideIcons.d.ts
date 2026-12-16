import type { ForwardRefExoticComponent, RefAttributes, SVGProps } from 'react';

export interface LucideProps extends SVGProps<SVGSVGElement> {
  size?: string | number;
  strokeWidth?: string | number;
  absoluteStrokeWidth?: boolean;
}

export type LucideIcon = ForwardRefExoticComponent<
  Omit<LucideProps, 'ref'> & RefAttributes<SVGSVGElement>
>;

export const AlertTriangle: LucideIcon;
export const ArrowRight: LucideIcon;
export const ArrowUp: LucideIcon;
export const Bell: LucideIcon;
export const BookOpen: LucideIcon;
export const Calculator: LucideIcon;
export const Check: LucideIcon;
export const CheckCircle2: LucideIcon;
export const ChevronLeft: LucideIcon;
export const ChevronRight: LucideIcon;
export const Coins: LucideIcon;
export const Copy: LucideIcon;
export const Crown: LucideIcon;
export const Download: LucideIcon;
export const ExternalLink: LucideIcon;
export const Gift: LucideIcon;
export const GitBranch: LucideIcon;
export const Globe: LucideIcon;
export const HardDrive: LucideIcon;
export const Heart: LucideIcon;
export const Laptop: LucideIcon;
export const LifeBuoy: LucideIcon;
export const Link2: LucideIcon;
export const LogOut: LucideIcon;
export const Maximize2: LucideIcon;
export const Menu: LucideIcon;
export const MousePointerClick: LucideIcon;
export const Play: LucideIcon;
export const Power: LucideIcon;
export const Radio: LucideIcon;
export const RefreshCw: LucideIcon;
export const RotateCcw: LucideIcon;
export const Save: LucideIcon;
export const Search: LucideIcon;
export const Send: LucideIcon;
export const Server: LucideIcon;
export const ShieldCheck: LucideIcon;
export const Sparkles: LucideIcon;
export const Swords: LucideIcon;
export const Terminal: LucideIcon;
export const Trash2: LucideIcon;
export const Trophy: LucideIcon;
export const Tv: LucideIcon;
export const Unlink: LucideIcon;
export const Upload: LucideIcon;
export const UploadCloud: LucideIcon;
export const User: LucideIcon;
export const Users: LucideIcon;
export const X: LucideIcon;
