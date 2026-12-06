// Design Tokens - Cinefolify
// Baseado nas decisões do ADR-008 e ADR-009

// ============================================================================
// CORES - Light Mode (CSS Variables)
// ============================================================================

export const lightColors = {
  // Backgrounds
  bg: '#FAF8F5',           // Off-white quente - principal
  'bg-elevated': '#FFFFFF', // Cards, modais
  'bg-subtle': '#F0EDE8',   // Hover states sutis

  // Foregrounds
  fg: '#1C1A18',            // Quase preto, marrom - texto principal
  'fg-muted': '#6B6560',    // Texto secundário
  'fg-subtle': '#9A938A',   // Placeholders, labels desabilitados

  // Brand / Accent
  accent: '#C47A4A',        // Terracota - Primary actions
  'accent-hover': '#B06A3D',
  'accent-light': '#E8D5CC',
  'accent-foreground': '#FAF8F5',

  // Semantic
  success: '#6B8E5C',       // Verde-oliva
  'success-hover': '#5A7A4D',
  'success-light': '#E8EDE4',
  'success-foreground': '#FAF8F5',

  warning: '#D4A54A',       // Âmbar suave
  'warning-hover': '#C09440',
  'warning-light': '#F5ECD8',
  'warning-foreground': '#1C1A18',

  error: '#C05A4A',         // Terracota escuro
  'error-hover': '#A84D3F',
  'error-light': '#F5E0DD',
  'error-foreground': '#FAF8F5',

  // Borders
  border: '#E8E2DC',        // Divisores padrão
  'border-strong': '#D4CBC0', // Focus rings, bordas mais fortes
  'border-subtle': '#F0EDE8', // Bordas muito sutis

  // Overlay
  overlay: 'rgba(28, 26, 24, 0.5)',
  'overlay-strong': 'rgba(28, 26, 24, 0.7)',
} as const;

// ============================================================================
// CORES - Dark Mode (CSS Variables)
// ============================================================================

export const darkColors = {
  // Backgrounds
  bg: '#1A1816',            // Quase preto quente
  'bg-elevated': '#23201D', // Cards, modais
  'bg-subtle': '#2D2A27',   // Hover states

  // Foregrounds
  fg: '#F0EDE8',            // Off-white quente
  'fg-muted': '#9A938A',    // Texto secundário
  'fg-subtle': '#6B6560',   // Placeholders

  // Brand / Accent
  accent: '#D49A6A',        // Terracota claro
  'accent-hover': '#E0A878',
  'accent-light': '#3D2E25',
  'accent-foreground': '#1A1816',

  // Semantic
  success: '#8AB86C',       // Verde-oliva claro
  'success-hover': '#98C47A',
  'success-light': '#2D3A25',
  'success-foreground': '#1A1816',

  warning: '#E0B85A',       // Âmbar claro
  'warning-hover': '#E8C46A',
  'warning-light': '#3D3625',
  'warning-foreground': '#1A1816',

  error: '#D48A6A',         // Terracota claro
  'error-hover': '#E09878',
  'error-light': '#3D2A25',
  'error-foreground': '#FAF8F5',

  // Borders
  border: '#3A3530',        // Divisores
  'border-strong': '#4A443D', // Focus rings
  'border-subtle': '#2D2A27', // Bordas sutis

  // Overlay
  overlay: 'rgba(0, 0, 0, 0.6)',
  'overlay-strong': 'rgba(0, 0, 0, 0.8)',
} as const;

// ============================================================================
// TIPOGRAFIA (ADR-008)
// ============================================================================

export const fonts = {
  display: 'var(--font-syne, "Syne", system-ui, sans-serif)',
  body: 'var(--font-dm-sans, "DM Sans", system-ui, sans-serif)',
  mono: 'var(--font-jetbrains-mono, "JetBrains Mono", monospace)',
} as const;

export const fontWeights = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const fontSizes = {
  // Display (Syne)
  'display-xl': 'clamp(2.5rem, 5vw, 4rem)',
  'display-lg': 'clamp(2rem, 4vw, 3rem)',
  'display-md': 'clamp(1.5rem, 3vw, 2.25rem)',
  'display-sm': 'clamp(1.25rem, 2.5vw, 1.75rem)',

  // Headings (Syne)
  'heading-lg': '1.5rem',
  'heading-md': '1.25rem',
  'heading-sm': '1.125rem',

  // Body (DM Sans)
  'body-lg': '1.125rem',
  'body-md': '1rem',
  'body-sm': '0.875rem',
  caption: '0.75rem',
} as const;

export const lineHeights = {
  tight: 1.1,
  snug: 1.2,
  normal: 1.5,
  relaxed: 1.6,
  loose: 1.75,
} as const;

export const letterSpacings = {
  tight: '-0.03em',
  snug: '-0.02em',
  normal: '0',
  wide: '0.02em',
} as const;

// ============================================================================
// ESPAÇAMENTO
// ============================================================================

export const spacing = {
  0: '0',
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  8: '2rem',      // 32px
  10: '2.5rem',   // 40px
  12: '3rem',     // 48px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
  24: '6rem',     // 96px
} as const;

// ============================================================================
// BORDER RADIUS
// ============================================================================

export const borderRadius = {
  none: '0',
  sm: '0.25rem',   // 4px
  md: '0.5rem',    // 8px
  lg: '0.75rem',   // 12px
  xl: '1rem',      // 16px
  '2xl': '1.5rem', // 24px
  '3xl': '2rem',   // 32px
  full: '9999px',
} as const;

// ============================================================================
// SHADOWS
// ============================================================================

export const shadows = {
  none: 'none',
  xs: '0 1px 2px -1px rgb(0 0 0 / 0.05)',
  sm: '0 1px 3px -1px rgb(0 0 0 / 0.08), 0 1px 2px -1px rgb(0 0 0 / 0.04)',
  md: '0 4px 6px -2px rgb(0 0 0 / 0.08), 0 2px 4px -2px rgb(0 0 0 / 0.04)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.04)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.08), 0 8px 10px -6px rgb(0 0 0 / 0.04)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.15)',
  inner: 'inset 0 2px 4px -1px rgb(0 0 0 / 0.05)',
  // Custom soft shadows
  soft: '0 2px 8px -2px rgb(28 26 24 / 0.08), 0 4px 16px -4px rgb(28 26 24 / 0.05)',
  medium: '0 4px 16px -4px rgb(28 26 24 / 0.1), 0 8px 32px -8px rgb(28 26 24 / 0.08)',
  strong: '0 8px 32px -8px rgb(28 26 24 / 0.15), 0 16px 64px -16px rgb(28 26 24 / 0.1)',
} as const;

// ============================================================================
// Z-INDEX
// ============================================================================

export const zIndex = {
  hide: -1,
  base: 0,
  dropdown: 100,
  sticky: 200,
  sheet: 300,
  modal: 400,
  popover: 500,
  tooltip: 600,
  toast: 700,
  max: 9999,
} as const;

// ============================================================================
// TRANSITIONS
// ============================================================================

export const transitions = {
  duration: {
    fast: '150ms',
    normal: '250ms',
    slow: '350ms',
  },
  easing: {
    linear: 'linear',
    easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
    easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    'ease-out-expo': 'cubic-bezier(0.19, 1, 0.22, 1)',
  },
} as const;

// ============================================================================
// BREAKPOINTS
// ============================================================================

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
} as const;

// ============================================================================
// MOTION PRESETS (ADR-010)
// ============================================================================

export const motionPresets = {
  // Springs
  spring: {
    gentle: { stiffness: 180, damping: 22 },      // Modais, sheets
    standard: { stiffness: 280, damping: 24 },    // Padrão: cards, listas
    snappy: { stiffness: 400, damping: 28 },      // Botões, toggles
  },
  // Stagger
  stagger: {
    children: 0.06,   // Lista items
    sections: 0.1,    // Seções
  },
  // Reduced motion
  reducedMotion: {
    duration: 0.15,
    ease: [0.25, 0.46, 0.45, 0.94], // easeOutCubic
  },
} as const;

// ============================================================================
// COMPONENT VARIANTS (CVA)
// ============================================================================

import { cva, type VariantProps } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center font-medium transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-accent-foreground hover:bg-accent-hover active:bg-accent/90 focus-visible:ring-accent',
        secondary: 'bg-bg-elevated text-fg border border-border hover:bg-subtle active:bg-subtle focus-visible:ring-border-strong',
        outline: 'bg-transparent text-fg border-2 border-border hover:bg-subtle active:bg-subtle focus-visible:ring-border-strong',
        ghost: 'bg-transparent text-fg hover:bg-subtle active:bg-subtle focus-visible:ring-border-strong',
        destructive: 'bg-error text-error-foreground hover:bg-error-hover active:bg-error/90 focus-visible:ring-error',
        success: 'bg-success text-success-foreground hover:bg-success-hover active:bg-success/90 focus-visible:ring-success',
      },
      size: {
        xs: 'px-3 py-1.5 text-caption gap-1.5',
        sm: 'px-4 py-2 text-body-sm gap-2',
        md: 'px-5 py-2.5 text-body-md gap-2',
        lg: 'px-6 py-3 text-body-lg gap-2.5',
        xl: 'px-8 py-4 text-heading-sm gap-3',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  }
);

export type ButtonVariants = VariantProps<typeof buttonVariants>;

export const inputVariants = cva(
  'w-full font-body transition-all duration-200 placeholder:text-fg-subtle focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-0 disabled:opacity-50 disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        default: 'bg-bg-elevated border border-border text-fg hover:border-border-strong focus-visible:ring-border-strong',
        filled: 'bg-subtle border border-transparent text-fg hover:bg-border-subtle focus-visible:ring-accent',
        outline: 'bg-transparent border-2 border-border text-fg hover:border-border-strong focus-visible:ring-accent',
      },
      size: {
        sm: 'px-3 py-2 text-body-sm rounded-md',
        md: 'px-4 py-2.5 text-body-md rounded-lg',
        lg: 'px-5 py-3 text-body-lg rounded-xl',
      },
      hasError: {
        true: 'border-error focus-visible:ring-error',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
      hasError: false,
    },
  }
);

export type InputVariants = VariantProps<typeof inputVariants>;

export const cardVariants = cva(
  'bg-bg-elevated border border-border transition-all duration-200',
  {
    variants: {
      variant: {
        default: '',
        elevated: 'shadow-medium',
        outlined: 'border-2 border-border',
        interactive: 'hover:shadow-medium hover:border-border-strong cursor-pointer',
      },
      padding: {
        none: '',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
      },
      radius: {
        md: 'rounded-lg',
        lg: 'rounded-xl',
        xl: 'rounded-2xl',
        full: 'rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'md',
      radius: 'lg',
    },
  }
);

export type CardVariants = VariantProps<typeof cardVariants>;

export const badgeVariants = cva(
  'inline-flex items-center font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-subtle text-fg-muted',
        primary: 'bg-accent-light text-accent',
        success: 'bg-success-light text-success',
        warning: 'bg-warning-light text-warning',
        error: 'bg-error-light text-error',
        outline: 'bg-transparent border border-border text-fg-muted',
      },
      size: {
        xs: 'px-2 py-0.5 text-caption rounded',
        sm: 'px-2.5 py-1 text-caption rounded-md',
        md: 'px-3 py-1 text-body-sm rounded-lg',
        lg: 'px-4 py-1.5 text-body-md rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export type BadgeVariants = VariantProps<typeof badgeVariants>;