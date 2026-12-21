import {
  Wrench,
  Zap,
  Paintbrush,
  Car,
  Truck,
  Hammer,
  Briefcase,
  Utensils,
  GraduationCap,
  Settings,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

const ICON_MAP = {
  Wrench,
  Zap,
  Paintbrush,
  Car,
  Truck,
  Hammer,
  Briefcase,
  Utensils,
  GraduationCap,
  Settings,
  ShieldCheck,
  Sparkles,
};

export const AVAILABLE_ICON_NAMES = Object.keys(ICON_MAP);

export function CategoryIcon({ name, className = 'w-5 h-5', strokeWidth = 2 }) {
  const Icon = ICON_MAP[name] || Wrench;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
