/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export interface FractionDisplayProps {
  numerator: number | string;
  denominator: number | string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'inline' | 'card' | 'choice' | 'hero';
  className?: string;
  barClassName?: string;
}

/**
 * Beautiful vertically stacked fraction with proportional horizontal bar,
 * rigorous baseline alignment, and arcade tactile presence.
 */
export const FractionDisplay: React.FC<FractionDisplayProps> = ({
  numerator,
  denominator,
  size = 'md',
  variant = 'inline',
  className = '',
  barClassName = '',
}) => {
  if (variant === 'hero') {
    // Large, grand illuminated fraction for the sacred challenge plaque
    return (
      <span className={`inline-flex flex-col items-center justify-center font-bold select-none leading-none px-2.5 py-1.5 tabular-nums ${className}`}>
        <span className="text-2xl sm:text-3xl md:text-4xl tracking-tight text-red-950 font-black font-display drop-shadow-xs">
          {numerator}
        </span>
        <span className={`w-full min-w-[32px] sm:min-w-[40px] h-[3.5px] bg-red-900 my-1 rounded-full shadow-xs ${barClassName}`} />
        <span className="text-2xl sm:text-3xl md:text-4xl tracking-tight text-red-950 font-black font-display drop-shadow-xs">
          {denominator}
        </span>
      </span>
    );
  }

  if (variant === 'choice') {
    // Large, tactile card fraction for multiple choice buttons
    return (
      <span className={`inline-flex flex-col items-center justify-center font-black select-none leading-none px-2 py-1 tabular-nums ${className}`}>
        <span className="text-base sm:text-lg md:text-xl tracking-tight font-black font-display">
          {numerator}
        </span>
        <span className={`w-full min-w-[22px] sm:min-w-[28px] h-[2.5px] bg-current my-[2.5px] rounded-full opacity-90 shadow-xs ${barClassName}`} />
        <span className="text-base sm:text-lg md:text-xl tracking-tight font-black font-display">
          {denominator}
        </span>
      </span>
    );
  }

  if (variant === 'card') {
    return (
      <span className={`inline-flex flex-col items-center justify-center font-black select-none leading-none px-1.5 py-0.5 tabular-nums ${className}`}>
        <span className="text-base sm:text-lg tracking-tight font-black font-display">
          {numerator}
        </span>
        <span className={`w-full min-w-[24px] h-[2.5px] bg-current my-1 rounded-full opacity-90 shadow-xs ${barClassName}`} />
        <span className="text-base sm:text-lg tracking-tight font-black font-display">
          {denominator}
        </span>
      </span>
    );
  }

  // Inline variant with precise baseline adjustment
  const sizeClasses = {
    xs: { num: 'text-[10px]', den: 'text-[10px]', bar: 'h-[1.5px] min-w-[13px] my-[1px]' },
    sm: { num: 'text-[12px]', den: 'text-[12px]', bar: 'h-[1.5px] min-w-[15px] my-[1.5px]' },
    md: { num: 'text-[13.5px] sm:text-[14.5px]', den: 'text-[13.5px] sm:text-[14.5px]', bar: 'h-[2px] min-w-[18px] my-[2px]' },
    lg: { num: 'text-base sm:text-lg', den: 'text-base sm:text-lg', bar: 'h-[2.5px] min-w-[22px] my-[2.5px]' },
    xl: { num: 'text-xl sm:text-2xl', den: 'text-xl sm:text-2xl', bar: 'h-[3px] min-w-[28px] my-[2.5px]' },
  }[size];

  return (
    <span className={`inline-flex flex-col items-center justify-center align-middle mx-1 font-bold select-none leading-none text-center tabular-nums -translate-y-[1px] ${className}`}>
      <span className={`${sizeClasses.num} font-black leading-none tracking-tight`}>
        {numerator}
      </span>
      <span className={`w-full ${sizeClasses.bar} bg-current rounded-full opacity-90 shadow-2xs ${barClassName}`} />
      <span className={`${sizeClasses.den} font-black leading-none tracking-tight`}>
        {denominator}
      </span>
    </span>
  );
};

/**
 * Parses and formats math operators (+, -, *, =, x) and parentheses with
 * clean mathematical spacing, high-contrast Sumi ink, and vertical centering.
 */
const renderMathTextWithOperators = (chunk: string, keyPrefix: string): React.ReactNode => {
  // Check if chunk contains operators or parentheses
  const tokenRegex = /(\(|\)|\s*[\+\-−=×÷\*]\s*|\b\d+°\b)/g;
  const parts = chunk.split(tokenRegex);

  return (
    <React.Fragment key={keyPrefix}>
      {parts.map((token, idx) => {
        if (!token) return null;

        // Parentheses
        if (token === '(' || token === ')') {
          return (
            <span
              key={`${keyPrefix}-${idx}`}
              className="font-mono text-amber-950 font-bold text-sm sm:text-base align-middle select-none px-1"
            >
              {token}
            </span>
          );
        }

        // Mathematical Operators (+, -, =, etc) with generous spacing & high-contrast ink
        const trimmed = token.trim();
        if (['+', '-', '−', '=', '×', '÷', '*'].includes(trimmed)) {
          const displayChar = trimmed === '-' || trimmed === '−' ? '−' : trimmed === '*' ? '×' : trimmed;
          return (
            <span
              key={`${keyPrefix}-${idx}`}
              className="inline-block mx-2 sm:mx-2.5 font-mono font-black text-stone-950 text-sm sm:text-base align-middle select-none drop-shadow-xs"
            >
              {displayChar}
            </span>
          );
        }

        // Degrees like "180°" or "360°"
        if (/^\d+°$/.test(token)) {
          return (
            <span
              key={`${keyPrefix}-${idx}`}
              className="inline-flex items-center font-bold text-amber-950 bg-amber-100/90 border border-amber-600/40 px-1.5 py-0.5 rounded-md shadow-2xs mx-1 align-middle"
            >
              <span className="font-display font-extrabold">{token.replace('°', '')}</span>
              <span className="text-amber-800 font-mono text-[11px] font-black ml-0.5">°</span>
            </span>
          );
        }

        // Plain narrative text
        return <span key={`${keyPrefix}-${idx}`}>{token}</span>;
      })}
    </React.Fragment>
  );
};

/**
 * Parses strings containing fraction patterns like "12/18", "3/4", or "2/5 + 1/5"
 * and renders inline stacked fractions with styled mathematical operators and subtle parchment highlight.
 */
export const FractionMathText: React.FC<{
  text: string;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  fractionClassName?: string;
  highlightFractions?: boolean;
}> = ({
  text,
  className = '',
  size = 'md',
  fractionClassName = 'text-red-950 font-black',
  highlightFractions = true,
}) => {
  if (!text) return null;

  // Regex to match mixed numbers like "2 3/5" or simple fractions like "12/18"
  const fractionRegex = /(\b\d+\s+\d+\/\d+\b|\b\d+\/\d+\b)/g;
  const parts = text.split(fractionRegex);

  return (
    <span className={`inline leading-relaxed ${className}`}>
      {parts.map((part, index) => {
        const mixedMatch = part.match(/^(\d+)\s+(\d+)\/(\d+)$/);
        if (mixedMatch) {
          const [, whole, num, den] = mixedMatch;
          return (
            <span
              key={index}
              className={`inline-flex items-center align-middle gap-1 ${
                highlightFractions
                  ? 'bg-amber-50/95 border border-amber-600/35 px-1.5 py-0.5 rounded-md shadow-2xs mx-0.5'
                  : 'mx-0.5'
              }`}
            >
              <span className={`font-black font-display tabular-nums ${fractionClassName}`}>
                {whole}
              </span>
              <FractionDisplay
                numerator={num}
                denominator={den}
                size={size}
                className={`${fractionClassName} mx-0`}
              />
            </span>
          );
        }

        if (/^\d+\/\d+$/.test(part)) {
          const [num, den] = part.split('/');
          return (
            <span
              key={index}
              className={`inline-flex items-center align-middle ${
                highlightFractions
                  ? 'bg-amber-50/95 border border-amber-600/35 px-1.5 py-0.5 rounded-md shadow-2xs mx-0.5'
                  : ''
              }`}
            >
              <FractionDisplay
                numerator={num}
                denominator={den}
                size={size}
                className={fractionClassName}
              />
            </span>
          );
        }

        // Render plain text with proper styling for math operators
        return renderMathTextWithOperators(part, `txt-${index}`);
      })}
    </span>
  );
};

/**
 * Formats a button answer alternative:
 * Checks if the string is a mixed number, pure fraction like "3/4", or contains an operation.
 */
export const AlternativeMathLabel: React.FC<{
  content: string;
  size?: 'sm' | 'md' | 'lg';
}> = ({ content, size = 'md' }) => {
  const trimmed = content.trim();

  // Mixed number like "1 1/4" or "2 1/3"
  const mixedMatch = trimmed.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixedMatch) {
    const [, whole, num, den] = mixedMatch;
    return (
      <span className="inline-flex items-center gap-1 justify-center tabular-nums">
        <span className="text-lg sm:text-xl font-black font-display leading-none">{whole}</span>
        <FractionDisplay numerator={num} denominator={den} variant="choice" className="px-1" />
      </span>
    );
  }

  // If it's a simple fraction like "3/4" or "2/3"
  if (/^\d+\/\d+$/.test(trimmed)) {
    const [num, den] = trimmed.split('/');
    return (
      <span className="inline-flex items-center gap-1.5 justify-center">
        <FractionDisplay numerator={num} denominator={den} variant="choice" />
      </span>
    );
  }

  // If it's degree notation with parenthetical explanation like "180° (meia volta)"
  if (/^\d+°\s*\([^\)]+\)$/.test(trimmed)) {
    const [deg, ...rest] = trimmed.split(' ');
    const note = rest.join(' ');
    return (
      <span className="inline-flex flex-col sm:flex-row items-center justify-center gap-1.5 leading-tight text-center">
        <span className="font-extrabold text-sm sm:text-base font-display tracking-tight text-amber-200">
          {deg}
        </span>
        <span className="text-[10px] sm:text-xs text-amber-300/90 font-medium font-dialogue">
          {note}
        </span>
      </span>
    );
  }

  // Pure degree like "120°" or "90°"
  if (/^\d+°$/.test(trimmed)) {
    return (
      <span className="inline-flex items-center justify-center font-extrabold text-sm sm:text-base font-display tracking-wide">
        <span>{trimmed.replace('°', '')}</span>
        <span className="text-amber-400 font-mono ml-0.5">°</span>
      </span>
    );
  }

  // If it's a fraction equation or expression with fraction like "1/4 + 2/4 = 3/4" or "3/5"
  if (trimmed.includes('/')) {
    return (
      <FractionMathText
        text={trimmed}
        size={size === 'lg' ? 'md' : 'sm'}
        fractionClassName="text-current font-black"
        highlightFractions={false}
      />
    );
  }

  // Otherwise, text/integers (e.g. "2 partes", "3 partes")
  return <span className="font-extrabold tracking-wide text-xs sm:text-sm">{trimmed}</span>;
};
