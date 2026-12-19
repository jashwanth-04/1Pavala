import React from 'react';

interface MorphIconProps {
  isSecond: boolean;
  first: React.ReactNode;
  second: React.ReactNode;
  size?: number;
  className?: string;
}

/**
 * Smoothly morphs one icon into another using scale + rotation + opacity crossfade.
 */
export const MorphIcon: React.FC<MorphIconProps> = ({
  isSecond,
  first,
  second,
  size = 18,
  className = '',
}) => {
  return (
    <span
      className={`morph-icon-slot shrink-0 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <span
        className={`morph-icon-layer ${
          !isSecond ? 'morph-icon-active' : 'morph-icon-inactive'
        }`}
      >
        {first}
      </span>
      <span
        className={`morph-icon-layer ${
          isSecond ? 'morph-icon-active' : 'morph-icon-inactive'
        }`}
      >
        {second}
      </span>
    </span>
  );
};
