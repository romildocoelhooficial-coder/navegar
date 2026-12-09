import React from 'react';
import {
  ArrowUp,
  CornerUpLeft,
  CornerUpRight,
  Flag,
  Navigation,
  RotateCcw,
  ArrowUpLeft,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';

interface ManeuverIconProps {
  maneuverKey?: string;
  className?: string;
}

export const ManeuverIcon: React.FC<ManeuverIconProps> = ({ maneuverKey = 'straight', className = 'w-6 h-6' }) => {
  switch (maneuverKey) {
    case 'turn-left':
      return <CornerUpLeft className={className} />;
    case 'turn-right':
      return <CornerUpRight className={className} />;
    case 'slight-left':
      return <ArrowUpLeft className={className} />;
    case 'slight-right':
      return <ArrowUpRight className={className} />;
    case 'roundabout':
      return <RefreshCw className={className} />;
    case 'uturn':
      return <RotateCcw className={className} />;
    case 'arrive':
      return <Flag className={className} />;
    case 'depart':
      return <Navigation className={className} />;
    case 'straight':
    default:
      return <ArrowUp className={className} />;
  }
};
