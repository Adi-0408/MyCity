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

export function CategoryIcon({ name, iconUrl, className = 'w-5 h-5', strokeWidth = 2 }) {
  const customSrc =
    iconUrl ||
    (typeof name === 'string' && (name.startsWith('data:image/') || name.startsWith('http://') || name.startsWith('https://'))
      ? name
      : '');
  if (customSrc) {
    return <img src={customSrc} alt="" className={`${className} object-contain rounded-sm`} aria-hidden="true" />;
  }
  const Icon = ICON_MAP[name] || Wrench;
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
