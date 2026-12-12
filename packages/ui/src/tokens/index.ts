// Design Tokens - Cinefolify
// Identidade visual: identidade_visual.webp (ADR-008/009 revisados em 2026-12-11)

// ============================================================================
// CORES - Light Mode (CSS Variables)
// ============================================================================

export const lightColors = {
  bg: '#F9FBF2', // Ivory
  'bg-elevated': '#FFFFFF', // Cards, modais
  'bg-subtle': '#EFF1E6', // Hover sutil
  fg: '#373F51', // Charcoal Blue, texto principal (10:1)
  'fg-muted': '#646B7D', // Texto secundário (5.1:1)
  'fg-subtle': '#8A90A0', // Placeholders, decorativo
  accent: '#F4743B', // Atomic Tangerine, só preenchimento
  'accent-hover': '#E5612A',
  'accent-light': '#FDE3D6',
  'accent-foreground': '#1B1B1E', // Texto sobre tangerine (6:1)
  'accent-text': '#CA460B', // Tangerine para texto/links (4.6:1)
  secondary: '#58A4B0', // Pacific Blue
  'secondary-hover': '#4A93A0',
  'secondary-light': '#DCEEF0',
  'secondary-foreground': '#1B1B1E',
  'secondary-text': '#3F7B84', // Pacific para texto (4.6:1)
  success: '#2F7A52',
  'success-hover': '#276645',
  'success-light': '#DDF0E4',
  'success-foreground': '#FFFFFF',
  warning: '#E8A33D',
  'warning-hover': '#D48F2A',
  'warning-light': '#FBEED6',
  'warning-foreground': '#1B1B1E',
  error: '#C93A3A',
  'error-hover': '#B03030',
  'error-light': '#F8DEDE',
  'error-foreground': '#FFFFFF',
  border: '#E3E6DA',
  'border-strong': '#C9CDBF',
  'border-subtle': '#EFF1E6',
  overlay: 'rgba(27, 27, 30, 0.5)',
  'overlay-strong': 'rgba(27, 27, 30, 0.7)',
} as const;

// ============================================================================
// CORES - Dark Mode (CSS Variables)
// ============================================================================

export const darkColors = {
  bg: '#1B1B1E', // Carbon Black
  'bg-elevated': '#262A33',
  'bg-subtle': '#2F3440',
  fg: '#F9FBF2', // Ivory
  'fg-muted': '#A3A8B4',
  'fg-subtle': '#737A8A',
  accent: '#F4743B', // Tangerine funciona como texto no escuro (6:1)
  'accent-hover': '#F78A57',
  'accent-light': '#3A2A22',
  'accent-foreground': '#1B1B1E',
  'accent-text': '#F4743B',
  secondary: '#58A4B0',
  'secondary-hover': '#6FB6C1',
  'secondary-light': '#1F3A3F',
  'secondary-foreground': '#1B1B1E',
  'secondary-text': '#6FB6C1',
  success: '#5DBB86',
  'success-hover': '#74C897',
  'success-light': '#1E3528',
  'success-foreground': '#1B1B1E',
  warning: '#F0B455',
  'warning-hover': '#F4C273',
  'warning-light': '#3A2F1C',
  'warning-foreground': '#1B1B1E',
  error: '#E06060',
  'error-hover': '#E87A7A',
  'error-light': '#3D2222',
  'error-foreground': '#1B1B1E',
  border: '#343946',
  'border-strong': '#454B5A',
  'border-subtle': '#2F3440',
  overlay: 'rgba(0, 0, 0, 0.6)',
  'overlay-strong': 'rgba(0, 0, 0, 0.8)',
} as const;

// ============================================================================
// TIPOGRAFIA (ADR-008)
// ============================================================================

export const fonts = {
  // Web usa a família do @fontsource; nativo usa os nomes registrados no expo-font
  display: '"Comfortaa", ui-rounded, system-ui, sans-serif',
  body: '"Poppins", system-ui, sans-serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;

/** Nomes de família para React Native (cada peso é uma família no expo-font) */
export const nativeFonts = {
  display: 'Comfortaa_700Bold',
  displayMedium: 'Comfortaa_500Medium',
  body: 'Poppins_400Regular',
  bodyMedium: 'Poppins_500Medium',
  bodySemibold: 'Poppins_600SemiBold',
  bodyBold: 'Poppins_700Bold',
} as const;

/** Paleta crua da marca */
export const brand = {
  tangerine: '#F4743B',
  ivory: '#F9FBF2',
  pacific: '#58A4B0',
  charcoal: '#373F51',
  carbon: '#1B1B1E',
} as const;

export const fontWeights = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const fontSizes = {
  // Display (Comfortaa)
  'display-xl': 'clamp(2.5rem, 5vw, 4rem)',
  'display-lg': 'clamp(2rem, 4vw, 3rem)',
  'display-md': 'clamp(1.5rem, 3vw, 2.25rem)',
  'display-sm': 'clamp(1.25rem, 2.5vw, 1.75rem)',

  // Headings (Comfortaa)
  'heading-lg': '1.5rem',
  'heading-md': '1.25rem',
  'heading-sm': '1.125rem',

  // Body (Poppins)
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