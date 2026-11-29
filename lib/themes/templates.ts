export const TEMPLATE_IDS = [
  'royal_heritage',
  'arctic_luxe',
  'amethyst_royale',
  'coastal_atelier',
  'urban_edge',
  'forest_signature',
  'obsidian_prestige',
  'terracotta_studio',
] as const;

export type TemplateId = (typeof TEMPLATE_IDS)[number];

export type ThemeScope = 'guest_only' | 'guest_and_dashboards';

export type FontKey =
  | 'playfair'
  | 'inter'
  | 'manrope'
  | 'cormorant'
  | 'dm_serif'
  | 'dm_sans'
  | 'space_grotesk'
  | 'lora'
  | 'cinzel'
  | 'jost';

export const FONT_CSS_STACKS: Record<FontKey, { label: string; cssVar: string; fallback: string }> = {
  playfair: { label: 'Playfair Display', cssVar: 'var(--font-playfair)', fallback: 'Georgia, serif' },
  inter: { label: 'Inter', cssVar: 'var(--font-inter)', fallback: 'system-ui, sans-serif' },
  manrope: { label: 'Manrope', cssVar: 'var(--font-manrope)', fallback: 'system-ui, sans-serif' },
  cormorant: { label: 'Cormorant Garamond', cssVar: 'var(--font-cormorant)', fallback: 'Georgia, serif' },
  dm_serif: { label: 'DM Serif Display', cssVar: 'var(--font-dm-serif)', fallback: 'Georgia, serif' },
  dm_sans: { label: 'DM Sans', cssVar: 'var(--font-dm-sans)', fallback: 'system-ui, sans-serif' },
  space_grotesk: { label: 'Space Grotesk', cssVar: 'var(--font-space-grotesk)', fallback: 'system-ui, sans-serif' },
  lora: { label: 'Lora', cssVar: 'var(--font-lora)', fallback: 'Georgia, serif' },
  cinzel: { label: 'Cinzel', cssVar: 'var(--font-cinzel)', fallback: 'Georgia, serif' },
  jost: { label: 'Jost', cssVar: 'var(--font-jost)', fallback: 'system-ui, sans-serif' },
};

export interface ColorPalette {
  id: string;
  name: string;
  primary: string;
  primaryDeep: string;
  secondary: string;
  accent: string;
  background: string;
  card: string;
  text: string;
  textMuted: string;
  border: string;
  onPrimary: string;
  onAccent: string;
  sidebarStart: string;
  sidebarEnd: string;
  sidebarText: string;
  sidebarAccent: string;
  isDark: boolean;
  chartSeries: [string, string, string, string, string];
}

export interface TemplateDefinition {
  id: TemplateId;
  name: string;
  tagline: string;
  description: string;
  previewImage: string;
  isDefault: boolean;
  isActive: boolean;
  displayOrder: number;
  defaultPalette: ColorPalette;
  headingFont: string;
  bodyFont: string;
  headingFontKey: FontKey;
  bodyFontKey: FontKey;
  allowCustomColors: boolean;
  supportedPaletteIds: string[];
  eligiblePlans: string[];
  updatedAt?: string;
}

export interface StoreAppearanceDraft {
  templateId: TemplateId;
  paletteId: string;
  customColors: Partial<ColorPalette> | null;
  headingFontKey?: FontKey;
  bodyFontKey?: FontKey;
  scope: ThemeScope;
  savedAt: string;
  savedBy: string | null;
}

export interface StoreAppearanceConfig {
  storeId: string;
  templateId: TemplateId;
  paletteId: string;
  customColors: Partial<ColorPalette> | null;
  headingFontKey?: FontKey;
  bodyFontKey?: FontKey;
  scope: ThemeScope;
  ownerCustomizationAllowed: boolean;
  status: 'default' | 'draft' | 'published';
  publishedAt: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
  version: number;
  draft: StoreAppearanceDraft | null;
}

export interface StoreAppearanceHistoryEntry {
  id: string;
  storeId: string;
  previousTemplateId: TemplateId;
  newTemplateId: TemplateId;
  previousPaletteId: string;
  newPaletteId: string;
  previousScope: ThemeScope;
  newScope: ThemeScope;
  changedBy: string | null;
  changedByEmail: string | null;
  changedAt: string;
  snapshot: StoreAppearanceDraft;
}

export interface ResolvedTheme {
  templateId: TemplateId;
  template: TemplateDefinition;
  palette: ColorPalette;
  headingFontKey: FontKey;
  bodyFontKey: FontKey;
}

export const DEFAULT_TEMPLATES: TemplateDefinition[] = [
  {
    id: 'royal_heritage',
    name: 'Royal Heritage',
    tagline: 'Burgundy, Cream & Champagne Gold',
    description: 'Premium traditional showroom with refined gold borders, serif headings, and classic luxury composition.',
    previewImage: '/templates/01_Royal_Heritage.png',
    isDefault: true,
    isActive: true,
    displayOrder: 1,
    headingFont: 'Playfair Display',
    bodyFont: 'Inter',
    headingFontKey: 'playfair',
    bodyFontKey: 'inter',
    allowCustomColors: true,
    supportedPaletteIds: ['royal_heritage', 'arctic_luxe', 'amethyst_royale', 'coastal_atelier', 'urban_edge', 'forest_signature', 'obsidian_prestige', 'terracotta_studio'],
    eligiblePlans: [],
    defaultPalette: {
      id: 'royal_heritage',
      name: 'Royal Burgundy & Gold',
      primary: '#6A0D2A',
      primaryDeep: '#45081C',
      secondary: '#8C1D40',
      accent: '#C9A45C',
      background: '#FFF4E6',
      card: '#FFFAF4',
      text: '#3B2529',
      textMuted: '#806C65',
      border: '#E6D5C3',
      onPrimary: '#FFF4E6',
      onAccent: '#45081C',
      sidebarStart: '#45081C',
      sidebarEnd: '#6A0D2A',
      sidebarText: '#FFF4E6',
      sidebarAccent: '#C9A45C',
      isDark: false,
      chartSeries: ['#6A0D2A', '#C9A45C', '#287D50', '#8C1D40', '#B7791F'],
    },
  },
  {
    id: 'arctic_luxe',
    name: 'Arctic Luxe',
    tagline: 'Navy Blue, Ice Blue & Steel',
    description: 'Clean, modern architectural storefront with prominent search bar, crisp white cards, and cool-toned geometry.',
    previewImage: '/templates/02_Arctic_Luxe.png',
    isDefault: false,
    isActive: true,
    displayOrder: 2,
    headingFont: 'Manrope',
    bodyFont: 'Inter',
    headingFontKey: 'manrope',
    bodyFontKey: 'inter',
    allowCustomColors: true,
    supportedPaletteIds: ['arctic_luxe', 'royal_heritage', 'urban_edge', 'coastal_atelier', 'forest_signature'],
    eligiblePlans: [],
    defaultPalette: {
      id: 'arctic_luxe',
      name: 'Arctic Navy & Ice',
      primary: '#0B2343',
      primaryDeep: '#061529',
      secondary: '#1D4E89',
      accent: '#5B9BD5',
      background: '#E6F4FF',
      card: '#FFFFFF',
      text: '#0B2343',
      textMuted: '#4A6583',
      border: '#C2DCF0',
      onPrimary: '#FFFFFF',
      onAccent: '#FFFFFF',
      sidebarStart: '#061529',
      sidebarEnd: '#0B2343',
      sidebarText: '#FFFFFF',
      sidebarAccent: '#5B9BD5',
      isDark: false,
      chartSeries: ['#0B2343', '#5B9BD5', '#1D4E89', '#287D50', '#3A7CA5'],
    },
  },
  {
    id: 'amethyst_royale',
    name: 'Amethyst Royale',
    tagline: 'Royal Purple, Lavender & Gold',
    description: 'Boutique showroom with soft lilac surfaces, editorial collections, rounded cards, and subtle gold accents.',
    previewImage: '/templates/03_Amethyst_Royale.png',
    isDefault: false,
    isActive: true,
    displayOrder: 3,
    headingFont: 'Cormorant Garamond',
    bodyFont: 'Manrope',
    headingFontKey: 'cormorant',
    bodyFontKey: 'manrope',
    allowCustomColors: true,
    supportedPaletteIds: ['amethyst_royale', 'royal_heritage', 'arctic_luxe', 'forest_signature', 'obsidian_prestige'],
    eligiblePlans: [],
    defaultPalette: {
      id: 'amethyst_royale',
      name: 'Amethyst & Gold',
      primary: '#6A0DAD',
      primaryDeep: '#4A087B',
      secondary: '#8F3CD1',
      accent: '#D4AF37',
      background: '#F8F2FF',
      card: '#FFFFFF',
      text: '#2D1441',
      textMuted: '#6D5482',
      border: '#E3D0F5',
      onPrimary: '#FFFFFF',
      onAccent: '#2D1441',
      sidebarStart: '#4A087B',
      sidebarEnd: '#6A0DAD',
      sidebarText: '#FFFFFF',
      sidebarAccent: '#D4AF37',
      isDark: false,
      chartSeries: ['#6A0DAD', '#D4AF37', '#9D5BD2', '#287D50', '#4A087B'],
    },
  },
  {
    id: 'coastal_atelier',
    name: 'Coastal Atelier',
    tagline: 'Teal Blue, Peach Beige & Copper',
    description: 'Contemporary interior-design showroom with asymmetric hero, peach-beige highlights, and warm copper accents.',
    previewImage: '/templates/04_Coastal_Atelier.png',
    isDefault: false,
    isActive: true,
    displayOrder: 4,
    headingFont: 'DM Serif Display',
    bodyFont: 'DM Sans',
    headingFontKey: 'dm_serif',
    bodyFontKey: 'dm_sans',
    allowCustomColors: true,
    supportedPaletteIds: ['coastal_atelier', 'terracotta_studio', 'forest_signature', 'arctic_luxe', 'royal_heritage'],
    eligiblePlans: [],
    defaultPalette: {
      id: 'coastal_atelier',
      name: 'Coastal Teal & Copper',
      primary: '#0F4C5C',
      primaryDeep: '#09323D',
      secondary: '#F7D7B8',
      accent: '#B87333',
      background: '#FFF8F0',
      card: '#FFFFFF',
      text: '#1D353C',
      textMuted: '#5C7379',
      border: '#EEDAC6',
      onPrimary: '#FFF8F0',
      onAccent: '#FFFFFF',
      sidebarStart: '#09323D',
      sidebarEnd: '#0F4C5C',
      sidebarText: '#FFF8F0',
      sidebarAccent: '#F7D7B8',
      isDark: false,
      chartSeries: ['#0F4C5C', '#B87333', '#2B7A78', '#E09F67', '#287D50'],
    },
  },
  {
    id: 'urban_edge',
    name: 'Urban Edge',
    tagline: 'Navy Blue, Mustard Yellow & Slate',
    description: 'High-efficiency commercial marketplace with sidebar category rail, mustard CTAs, and spec-focused product cards.',
    previewImage: '/templates/05_Urban_Edge.png',
    isDefault: false,
    isActive: true,
    displayOrder: 5,
    headingFont: 'Space Grotesk',
    bodyFont: 'Inter',
    headingFontKey: 'space_grotesk',
    bodyFontKey: 'inter',
    allowCustomColors: true,
    supportedPaletteIds: ['urban_edge', 'arctic_luxe', 'royal_heritage', 'forest_signature'],
    eligiblePlans: [],
    defaultPalette: {
      id: 'urban_edge',
      name: 'Urban Navy & Mustard',
      primary: '#0D2746',
      primaryDeep: '#07182E',
      secondary: '#244A73',
      accent: '#F2B705',
      background: '#F9F6EF',
      card: '#FFFFFF',
      text: '#0D2746',
      textMuted: '#5A6B7C',
      border: '#DCE3EB',
      onPrimary: '#FFFFFF',
      onAccent: '#0D2746',
      sidebarStart: '#07182E',
      sidebarEnd: '#0D2746',
      sidebarText: '#FFFFFF',
      sidebarAccent: '#F2B705',
      isDark: false,
      chartSeries: ['#0D2746', '#F2B705', '#244A73', '#287D50', '#D97706'],
    },
  },
  {
    id: 'forest_signature',
    name: 'Forest Signature',
    tagline: 'Forest Green, Cream Beige & Bronze',
    description: 'Natural luxury showroom with deep forest-green navigation, warm cream surfaces, and refined bronze highlights.',
    previewImage: '/templates/06_Forest_Signature.png',
    isDefault: false,
    isActive: true,
    displayOrder: 6,
    headingFont: 'Lora',
    bodyFont: 'Manrope',
    headingFontKey: 'lora',
    bodyFontKey: 'manrope',
    allowCustomColors: true,
    supportedPaletteIds: ['forest_signature', 'coastal_atelier', 'terracotta_studio', 'royal_heritage'],
    eligiblePlans: [],
    defaultPalette: {
      id: 'forest_signature',
      name: 'Forest Green & Bronze',
      primary: '#0D3B2E',
      primaryDeep: '#07241B',
      secondary: '#1B5E4A',
      accent: '#A58A5C',
      background: '#F8EBD6',
      card: '#FFFCF5',
      text: '#162B23',
      textMuted: '#5A6B62',
      border: '#E2D2BA',
      onPrimary: '#FFFCF5',
      onAccent: '#FFFFFF',
      sidebarStart: '#07241B',
      sidebarEnd: '#0D3B2E',
      sidebarText: '#FFFCF5',
      sidebarAccent: '#A58A5C',
      isDark: false,
      chartSeries: ['#0D3B2E', '#A58A5C', '#1B5E4A', '#287D50', '#B7791F'],
    },
  },
  {
    id: 'obsidian_prestige',
    name: 'Obsidian Prestige',
    tagline: 'Obsidian Black, Charcoal & Metallic Gold',
    description: 'High-contrast dark luxury showroom with charcoal product cards, metallic gold borders, and dramatic presentation.',
    previewImage: '/templates/07_Obsidian_Prestige.png',
    isDefault: false,
    isActive: true,
    displayOrder: 7,
    headingFont: 'Cinzel',
    bodyFont: 'Inter',
    headingFontKey: 'cinzel',
    bodyFontKey: 'inter',
    allowCustomColors: true,
    supportedPaletteIds: ['obsidian_prestige', 'royal_heritage', 'amethyst_royale'],
    eligiblePlans: [],
    defaultPalette: {
      id: 'obsidian_prestige',
      name: 'Obsidian & Metallic Gold',
      primary: '#D4AF37',
      primaryDeep: '#141414',
      secondary: '#292929',
      accent: '#D4AF37',
      background: '#141414',
      card: '#292929',
      text: '#F5F1E8',
      textMuted: '#B5ADA0',
      border: '#3D382E',
      onPrimary: '#141414',
      onAccent: '#141414',
      sidebarStart: '#0E0E0E',
      sidebarEnd: '#1E1E1E',
      sidebarText: '#F5F1E8',
      sidebarAccent: '#D4AF37',
      isDark: true,
      chartSeries: ['#D4AF37', '#F5F1E8', '#9CA3AF', '#34D399', '#F59E0B'],
    },
  },
  {
    id: 'terracotta_studio',
    name: 'Terracotta Studio',
    tagline: 'Terracotta, Sand Beige & Espresso',
    description: 'Contemporary minimalist showroom with earthy terracotta accents, warm sand surfaces, and editorial spacing.',
    previewImage: '/templates/08_Terracotta_Studio.png',
    isDefault: false,
    isActive: true,
    displayOrder: 8,
    headingFont: 'DM Serif Display',
    bodyFont: 'Jost',
    headingFontKey: 'dm_serif',
    bodyFontKey: 'jost',
    allowCustomColors: true,
    supportedPaletteIds: ['terracotta_studio', 'coastal_atelier', 'forest_signature', 'royal_heritage'],
    eligiblePlans: [],
    defaultPalette: {
      id: 'terracotta_studio',
      name: 'Terracotta & Sand',
      primary: '#A65338',
      primaryDeep: '#7B3B26',
      secondary: '#D6B49A',
      accent: '#D6B49A',
      background: '#F4E5D5',
      card: '#FAF3EC',
      text: '#382E29',
      textMuted: '#75645B',
      border: '#DFC8B4',
      onPrimary: '#FAF3EC',
      onAccent: '#382E29',
      sidebarStart: '#7B3B26',
      sidebarEnd: '#A65338',
      sidebarText: '#FAF3EC',
      sidebarAccent: '#F4E5D5',
      isDark: false,
      chartSeries: ['#A65338', '#D6B49A', '#7B3B26', '#287D50', '#B87333'],
    },
  },
];

export const TEMPLATE_MAP: Record<TemplateId, TemplateDefinition> = Object.fromEntries(
  DEFAULT_TEMPLATES.map((t) => [t.id, t]),
) as Record<TemplateId, TemplateDefinition>;

export const PALETTE_MAP: Record<string, ColorPalette> = Object.fromEntries(
  DEFAULT_TEMPLATES.map((t) => [t.defaultPalette.id, t.defaultPalette]),
);

export function isTemplateId(value: unknown): value is TemplateId {
  return typeof value === 'string' && (TEMPLATE_IDS as readonly string[]).includes(value);
}

export function sanitizeHex(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  return null;
}

export function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '106 13 42';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '106 13 42';
  return `${r} ${g} ${b}`;
}

export function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const channels = [0, 2, 4].map((offset) => {
    const val = parseInt(clean.slice(offset, offset + 2), 16) / 255;
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * (channels[0] ?? 0) + 0.7152 * (channels[1] ?? 0) + 0.0722 * (channels[2] ?? 0);
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function validateCustomColors(
  custom: Partial<ColorPalette> | null | undefined,
  base: ColorPalette,
): { valid: boolean; errors: string[]; sanitized: Partial<ColorPalette> | null } {
  if (!custom) return { valid: true, errors: [], sanitized: null };
  const merged: ColorPalette = { ...base };
  const sanitized: Partial<ColorPalette> = {};
  const colorFields: (keyof ColorPalette)[] = [
    'primary',
    'primaryDeep',
    'secondary',
    'accent',
    'background',
    'card',
    'text',
    'textMuted',
    'border',
    'onPrimary',
    'onAccent',
  ];

  for (const key of colorFields) {
    const raw = custom[key];
    if (raw !== undefined) {
      const hex = sanitizeHex(raw);
      if (!hex) {
        return { valid: false, errors: [`Invalid hex color for ${key}.`], sanitized: null };
      }
      (merged[key] as string) = hex;
      (sanitized[key] as string) = hex;
    }
  }

  const errors: string[] = [];
  if (contrastRatio(merged.text, merged.background) < 4.5) {
    errors.push('Text color must have at least 4.5:1 contrast against the page background.');
  }
  if (contrastRatio(merged.text, merged.card) < 4.5) {
    errors.push('Text color must have at least 4.5:1 contrast against the card background.');
  }
  if (contrastRatio(merged.primary, merged.background) < 2.2) {
    errors.push('Primary color must remain clearly distinguishable from the background.');
  }

  return { valid: errors.length === 0, errors, sanitized: Object.keys(sanitized).length > 0 ? sanitized : null };
}

export function defaultStoreAppearance(storeId: string): StoreAppearanceConfig {
  return {
    storeId,
    templateId: 'royal_heritage',
    paletteId: 'royal_heritage',
    customColors: null,
    headingFontKey: 'playfair',
    bodyFontKey: 'inter',
    scope: 'guest_only',
    ownerCustomizationAllowed: true,
    status: 'default',
    publishedAt: null,
    updatedAt: null,
    updatedBy: null,
    version: 1,
    draft: null,
  };
}

export function resolveThemeTokens(
  input?: {
    templateId?: string | null;
    paletteId?: string | null;
    customColors?: Partial<ColorPalette> | null;
    headingFontKey?: FontKey | null;
    bodyFontKey?: FontKey | null;
  } | null,
  templates: TemplateDefinition[] = DEFAULT_TEMPLATES,
): ResolvedTheme {
  const tplId: TemplateId = isTemplateId(input?.templateId) ? input.templateId : 'royal_heritage';
  const template = templates.find((t) => t.id === tplId) ?? TEMPLATE_MAP.royal_heritage;
  const basePalette = (input?.paletteId && PALETTE_MAP[input.paletteId]) || template.defaultPalette;

  const palette: ColorPalette = { ...basePalette };
  if (input?.customColors) {
    const keys: (keyof ColorPalette)[] = [
      'primary',
      'primaryDeep',
      'secondary',
      'accent',
      'background',
      'card',
      'text',
      'textMuted',
      'border',
      'onPrimary',
      'onAccent',
      'sidebarStart',
      'sidebarEnd',
      'sidebarText',
      'sidebarAccent',
    ];
    for (const key of keys) {
      const hex = sanitizeHex(input.customColors[key]);
      if (hex) (palette[key] as string) = hex;
    }
    if (typeof input.customColors.isDark === 'boolean') {
      palette.isDark = input.customColors.isDark;
    } else {
      palette.isDark = relativeLuminance(palette.background) < 0.2;
    }
  }

  return {
    templateId: template.id,
    template,
    palette,
    headingFontKey: input?.headingFontKey && FONT_CSS_STACKS[input.headingFontKey] ? input.headingFontKey : template.headingFontKey,
    bodyFontKey: input?.bodyFontKey && FONT_CSS_STACKS[input.bodyFontKey] ? input.bodyFontKey : template.bodyFontKey,
  };
}

export function buildThemeCssVars(resolved: ResolvedTheme): Record<string, string> {
  const p = resolved.palette;
  const headingStack = FONT_CSS_STACKS[resolved.headingFontKey];
  const bodyStack = FONT_CSS_STACKS[resolved.bodyFontKey];

  return {
    '--zb-primary-rgb': hexToRgbTriplet(p.primary),
    '--zb-primary-deep-rgb': hexToRgbTriplet(p.primaryDeep),
    '--zb-secondary-rgb': hexToRgbTriplet(p.secondary),
    '--zb-accent-rgb': hexToRgbTriplet(p.accent),
    '--zb-bg-rgb': hexToRgbTriplet(p.background),
    '--zb-card-rgb': hexToRgbTriplet(p.card),
    '--zb-text-rgb': hexToRgbTriplet(p.text),
    '--zb-text-muted-rgb': hexToRgbTriplet(p.textMuted),
    '--zb-border-rgb': hexToRgbTriplet(p.border),
    '--zb-on-primary-rgb': hexToRgbTriplet(p.onPrimary),
    '--zb-on-accent-rgb': hexToRgbTriplet(p.onAccent),
    '--zb-sidebar-start-rgb': hexToRgbTriplet(p.sidebarStart),
    '--zb-sidebar-end-rgb': hexToRgbTriplet(p.sidebarEnd),
    '--zb-sidebar-text-rgb': hexToRgbTriplet(p.sidebarText),
    '--zb-sidebar-accent-rgb': hexToRgbTriplet(p.sidebarAccent),
    '--zb-burgundy': p.primary,
    '--zb-deep-burgundy': p.primaryDeep,
    '--zb-cream': p.background,
    '--zb-gold': p.accent,
    '--zb-card': p.card,
    '--zb-text': p.text,
    '--zb-text-muted': p.textMuted,
    '--zb-border': p.border,
    '--font-display': `${headingStack.cssVar}, ${headingStack.fallback}`,
    '--font-ui': `${bodyStack.cssVar}, ${bodyStack.fallback}`,
    '--zb-font-display': `${headingStack.cssVar}, ${headingStack.fallback}`,
    '--zb-font-ui': `${bodyStack.cssVar}, ${bodyStack.fallback}`,
    'colorScheme': p.isDark ? 'dark' : 'light',
  };
}
