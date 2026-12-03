import React from "react";

export function LeafCodeLogo({ height = 32, className = "" }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 175 40"
      style={{ height, width: "auto", display: "block" }}
      className={`select-none ${className}`}
      aria-label="LeafCode"
    >
      <defs>
        <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#58D46B" />
          <stop offset="100%" stopColor="#279A38" />
        </linearGradient>
        <linearGradient id="leafGrad2" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#39B54A" />
          <stop offset="100%" stopColor="#6EE7B7" />
        </linearGradient>
      </defs>
      {/* Stylized 'L' Leaf Icon Emblem */}
      <g transform="translate(2, 2)">
        {/* 'L' Stem & Base formed by a stylized green leaf */}
        <path
          d="M 8 3 C 10 3 13 4 13 7 C 13 14 13 22 13 27 C 14 28 17 29 22 29 C 26 29 29 28 30 30 C 31 32 29 35 24 35 C 18 35 11 35 7 35 C 5 35 4 33 4 30 C 4 22 4 12 4 6 C 4 4 6 3 8 3 Z"
          fill="url(#leafGrad)"
        />
        {/* Leaf overlay in the 'L' corner */}
        <path
          d="M 13 8 C 22 8 30 16 30 27 C 30 32 26 35 20 35 C 13 35 8 28 8 20 C 8 13 10 9 13 8 Z"
          fill="url(#leafGrad2)"
          opacity="0.88"
        />
        {/* Fine Leaf Vein following the L curve */}
        <path
          d="M 8 9 C 13 15 19 22 26 29"
          stroke="#080F0B"
          strokeWidth="1.6"
          strokeLinecap="round"
          fill="none"
          opacity="0.4"
        />
      </g>
      {/* Brand Text: LeafCode */}
      <text
        x="38"
        y="29"
        fontFamily="'Sora', 'Plus Jakarta Sans', system-ui, sans-serif"
        fontSize="25"
        fontWeight="700"
        letterSpacing="-0.5"
      >
        <tspan fill="url(#leafGrad)">Leaf</tspan>
        <tspan fill="#FFFFFF">Code</tspan>
      </text>
    </svg>
  );
}

export const GroxvelLogo = LeafCodeLogo;
export default LeafCodeLogo;
