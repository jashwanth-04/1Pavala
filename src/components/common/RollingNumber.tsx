import React, { useEffect, useRef, useState } from 'react';
import { formatCurrency } from '../../utils/formatters';

interface RollingNumberProps {
  value: number;
  currencySymbol: string;
  duration?: number;
  className?: string;
}

/**
 * Web/APK equivalent of SwiftUI's `.contentTransition(.numericText())`.
 * Keeps the currency symbol fixed and cleanly rolls only changed digits (~0.2s).
 * Outgoing digits are always unmounted after the animation so they can never overlap.
 */
export const RollingNumber: React.FC<RollingNumberProps> = ({
  value,
  currencySymbol,
  duration = 620,
  className = '',
}) => {
  const formatted = formatCurrency(value, currencySymbol);
  const numberPart = formatted.startsWith(currencySymbol)
    ? formatted.slice(currencySymbol.length)
    : formatted;

  const prevValueRef = useRef<number>(value);
  const prevNumberRef = useRef<string>(numberPart);
  const timerRef = useRef<number | null>(null);

  const [anim, setAnim] = useState<{
    active: boolean;
    prevDigitsOnly: string;
    direction: 'up' | 'down';
    changeKey: number;
  }>({
    active: false,
    prevDigitsOnly: numberPart.replace(/\D/g, ''),
    direction: 'up',
    changeKey: 0,
  });

  useEffect(() => {
    if (numberPart === prevNumberRef.current) return;

    const direction: 'up' | 'down' = value >= prevValueRef.current ? 'up' : 'down';
    const prevDigitsOnly = prevNumberRef.current.replace(/\D/g, '');

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    setAnim((prev) => ({
      active: true,
      prevDigitsOnly,
      direction,
      changeKey: prev.changeKey + 1,
    }));

    prevValueRef.current = value;
    prevNumberRef.current = numberPart;

    // Guarantee outgoing layer is always removed once the 0.2s roll finishes
    timerRef.current = window.setTimeout(() => {
      setAnim((prev) => ({
        ...prev,
        active: false,
      }));
      timerRef.current = null;
    }, duration + 40);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [value, numberPart, duration]);

  const chars = numberPart.split('');
  const currDigitCount = numberPart.replace(/\D/g, '').length;
  let digitIndexFromLeft = 0;

  return (
    <span
      className={`tabular-nums inline-flex items-baseline leading-none ${className}`}
      aria-label={formatted}
    >
      {formatted.startsWith(currencySymbol) && (
        <span className="inline-block whitespace-pre" style={{ lineHeight: '1.08' }}>
          {currencySymbol}
        </span>
      )}

      {chars.map((char, idx) => {
        const isDigit = /\d/.test(char);

        if (!isDigit) {
          return (
            <span
              key={`sep-${chars.length - idx}`}
              className="inline-block whitespace-pre"
              style={{ lineHeight: '1.08' }}
            >
              {char}
            </span>
          );
        }

        const placeFromRight = currDigitCount - digitIndexFromLeft;
        const prevDigitIdx = anim.prevDigitsOnly.length - placeFromRight;
        const prevChar =
          anim.active && prevDigitIdx >= 0 ? anim.prevDigitsOnly[prevDigitIdx] : null;
        digitIndexFromLeft += 1;

        const isNewDigit = anim.active && prevChar === null;
        const didChange = anim.active && prevChar !== null && prevChar !== char;
        const shouldRollIn = didChange || isNewDigit;

        return (
          <span
            key={`digit-${placeFromRight}`}
            className="relative inline-flex overflow-hidden align-bottom justify-center"
            style={{ height: '1.08em', lineHeight: '1.08em' }}
          >
            {didChange && (
              <span
                key={`out-${anim.changeKey}`}
                aria-hidden="true"
                className={`absolute inset-x-0 top-0 inline-block text-center pointer-events-none ${
                  anim.direction === 'up' ? 'numeric-roll-out-up' : 'numeric-roll-out-down'
                }`}
                style={{ animationDuration: `${duration}ms` }}
              >
                {prevChar}
              </span>
            )}
            <span
              key={`in-${anim.changeKey}`}
              className={`inline-block text-center ${
                shouldRollIn
                  ? anim.direction === 'up'
                    ? 'numeric-roll-in-up'
                    : 'numeric-roll-in-down'
                  : ''
              }`}
              style={shouldRollIn ? { animationDuration: `${duration}ms` } : undefined}
            >
              {char}
            </span>
          </span>
        );
      })}
    </span>
  );
};
