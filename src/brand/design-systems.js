(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VitrineDesignSystems = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /**
   * 7 Design Systems distintos por categoria (design-system-squad v15).
   * Fontes SIL OFL self-hosted em assets/fonts/ (zero dependencia de fontes Windows ou CDN).
   * Contraste WCAG AA >= 4.5:1 validado por categoria.
   */
  const CATEGORY_DESIGN_SYSTEMS = {
    lanchonete: {
      dsId: 'express-craving',
      label: 'Express Craving Delivery',
      aestheticMood: 'vibrant-craving',
      colorScheme: 'light',
      headerStyle: 'brand-solid',
      fontHeading: "'Bricolage Grotesque', system-ui, sans-serif",
      fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
      headingWeight: '700',
      headingTransform: 'none',
      letterSpacingHeading: '-0.02em',
      cardRadius: '14px',
      controlRadius: '9999px',
      borderWidth: '1px',
      surfaces: {
        canvas: '#FFF8F6',
        card: '#FFFFFF',
        muted: '#FFE4E0',
        subtle: '#FFF1EF',
        hairline: 'rgba(180, 35, 24, 0.14)',
        textPrimary: '#111827',
        textMuted: '#4B5563',
        shadowCard: '0 4px 14px rgba(180, 35, 24, 0.08)',
      },
      benchmarkRef: 'docs/v15/p01-direcoes-visuais.md#lanchonete (clean-room Pista B)',
    },
    padaria: {
      dsId: 'artisanal-atelier',
      label: 'Artisanal Heritage Atelier',
      aestheticMood: 'warm-parchment',
      colorScheme: 'light',
      headerStyle: 'cream-double-rule',
      fontHeading: "'Fraunces', Georgia, serif",
      fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
      headingWeight: '700',
      headingTransform: 'none',
      letterSpacingHeading: '-0.01em',
      cardRadius: '10px',
      controlRadius: '9999px',
      borderWidth: '1px',
      surfaces: {
        canvas: '#FBF6EE',
        card: '#FFFDF9',
        muted: '#EFE4D2',
        subtle: '#F6EDE0',
        hairline: '#DECBB4',
        textPrimary: '#2D1E14',
        textMuted: '#5E4636',
        shadowCard: '0 2px 8px rgba(94, 70, 54, 0.07)',
      },
      benchmarkRef: 'docs/v15/p01-direcoes-visuais.md#padaria (clean-room Pista B)',
    },
    petshop: {
      dsId: 'playful-club',
      label: 'Friendly Rounded Pet Club',
      aestheticMood: 'mint-club-bubbly',
      colorScheme: 'light',
      headerStyle: 'curved-club',
      fontHeading: "'Nunito', system-ui, sans-serif",
      fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
      headingWeight: '700',
      headingTransform: 'none',
      letterSpacingHeading: '-0.01em',
      cardRadius: '22px',
      controlRadius: '9999px',
      borderWidth: '2px',
      surfaces: {
        canvas: '#ECFDF6',
        card: '#FFFFFF',
        muted: '#D1FAE5',
        subtle: '#F0FDF9',
        hairline: '#99F6E4',
        textPrimary: '#0F2E28',
        textMuted: '#28594E',
        shadowCard: '0 6px 16px rgba(15, 118, 110, 0.09)',
      },
      benchmarkRef: 'docs/v15/p01-direcoes-visuais.md#petshop (clean-room Pista B)',
    },
    oficina: {
      dsId: 'precision-telemetry',
      label: 'Diagnostico Claro Concessionaria',
      aestheticMood: 'clean-steel-diagnostics',
      colorScheme: 'light',
      headerStyle: 'dealership-bay',
      fontHeading: "'Barlow Condensed', system-ui, sans-serif",
      fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
      headingWeight: '700',
      headingTransform: 'uppercase',
      letterSpacingHeading: '0.02em',
      cardRadius: '8px',
      controlRadius: '8px',
      borderWidth: '1px',
      surfaces: {
        canvas: '#F4F6F9',
        card: '#FFFFFF',
        muted: '#E8EEF5',
        subtle: '#F8FAFC',
        hairline: '#CBD5E1',
        textPrimary: '#0F172A',
        textMuted: '#475569',
        shadowCard: '0 2px 8px rgba(15, 23, 42, 0.05)',
        primaryOverride: '#0369A1',
        onPrimaryOverride: '#FFFFFF',
        inkAccentOverride: '#075985',
        surfaceTintOverride: '#EFF6FF',
        borderTintOverride: '#BAE6FD',
      },
      benchmarkRef: 'docs/v15/p01-direcoes-visuais.md#oficina (Opcao A — Diagnóstico Claro)',
    },
    barbearia: {
      dsId: 'heritage-grooming',
      label: 'Obsidian & Brass Grooming Ledger',
      aestheticMood: 'matte-obsidian-brass',
      colorScheme: 'dark',
      headerStyle: 'brass-double-bar',
      fontHeading: "'Playfair Display', Georgia, serif",
      fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
      headingWeight: '700',
      headingTransform: 'none',
      letterSpacingHeading: '0.01em',
      cardRadius: '4px',
      controlRadius: '4px',
      borderWidth: '1px',
      surfaces: {
        canvas: '#141210',
        card: '#1D1916',
        muted: '#29231E',
        subtle: '#191613',
        hairline: '#44382C',
        textPrimary: '#F5EFE6',
        textMuted: '#D6CBC0',
        shadowCard: 'none',
        primaryOverride: '#D97706',
        onPrimaryOverride: '#141210',
        inkAccentOverride: '#FBBF24',
        surfaceTintOverride: '#292118',
        borderTintOverride: '#785626',
      },
      benchmarkRef: 'docs/v15/p01-direcoes-visuais.md#barbearia (Opcao A — Obsidiana & Latao)',
    },
    moda: {
      dsId: 'minimal-runway',
      label: 'Minimalist Runway Gallery',
      aestheticMood: 'monochrome-editorial',
      colorScheme: 'light',
      headerStyle: 'centered-hairline-runway',
      fontHeading: "'Archivo', system-ui, sans-serif",
      fontBody: "'Plus Jakarta Sans', system-ui, sans-serif",
      headingWeight: '700',
      headingTransform: 'uppercase',
      letterSpacingHeading: '0.06em',
      cardRadius: '0px',
      controlRadius: '0px',
      borderWidth: '1px',
      surfaces: {
        canvas: '#FFFFFF',
        card: '#FFFFFF',
        muted: '#F4F4F5',
        subtle: '#FAFAFA',
        hairline: '#18181B',
        textPrimary: '#09090B',
        textMuted: '#52525B',
        shadowCard: 'none',
        primaryOverride: '#09090B',
        onPrimaryOverride: '#FFFFFF',
        inkAccentOverride: '#18181B',
        surfaceTintOverride: '#F4F4F5',
        borderTintOverride: '#27272A',
      },
      benchmarkRef: 'docs/v15/p01-direcoes-visuais.md#moda (Opcao A — Lookbook Monocromatico)',
    },
    floricultura: {
      dsId: 'botanical-conservatory',
      label: 'Galeria Botanica Minimalista',
      aestheticMood: 'moss-ivory-gallery',
      colorScheme: 'light',
      headerStyle: 'botanical-minimal-gallery',
      fontHeading: "'Cormorant Garamond', Georgia, serif",
      fontBody: "'DM Sans', system-ui, sans-serif",
      headingWeight: '700',
      headingTransform: 'none',
      letterSpacingHeading: '0em',
      cardRadius: '18px 4px 18px 4px',
      controlRadius: '16px 4px 16px 4px',
      borderWidth: '1px',
      surfaces: {
        canvas: '#FFFFFF',
        card: '#FCFDFB',
        muted: '#EEF5EF',
        subtle: '#F8FBF8',
        hairline: '#9FC2A7',
        textPrimary: '#132A1C',
        textMuted: '#3B5C47',
        shadowCard: '0 4px 14px rgba(20, 83, 45, 0.05)',
        primaryOverride: '#166534',
        onPrimaryOverride: '#FFFFFF',
        inkAccentOverride: '#14532D',
        surfaceTintOverride: '#ECFDF3',
        borderTintOverride: '#A7F3D0',
      },
      benchmarkRef: 'docs/v15/p01-direcoes-visuais.md#floricultura (Opcao B — Galeria Botanica Minimalista)',
    },
  };

  function getDesignSystemForCategory(vertical) {
    const key = String(vertical || 'lanchonete').toLowerCase();
    return CATEGORY_DESIGN_SYSTEMS[key] || CATEGORY_DESIGN_SYSTEMS.lanchonete;
  }

  // A cor do design system e so o ponto de partida: quando o lojista escolhe a propria cor no
  // Estudio (customized), ela vence. Em temas escuros os tons de tinta/superficie continuam os do
  // design system, que foram calibrados para fundo escuro.
  function resolveBrandColors(ds, tokens, customized) {
    const surf = (ds && ds.surfaces) || {};
    const dark = ds && ds.colorScheme === 'dark';
    if (customized) {
      return {
        primary: tokens.primary,
        onPrimary: tokens.onPrimary,
        inkAccent: dark ? (surf.inkAccentOverride || tokens.inkAccent) : tokens.inkAccent,
        surfaceTint: dark ? (surf.surfaceTintOverride || tokens.surfaceTint) : tokens.surfaceTint,
        borderTint: dark ? (surf.borderTintOverride || tokens.borderTint) : tokens.borderTint,
      };
    }
    return {
      primary: surf.primaryOverride || tokens.primary,
      onPrimary: surf.onPrimaryOverride || tokens.onPrimary,
      inkAccent: surf.inkAccentOverride || tokens.inkAccent,
      surfaceTint: surf.surfaceTintOverride || tokens.surfaceTint,
      borderTint: surf.borderTintOverride || tokens.borderTint,
    };
  }

  // v20: raio de CAIXA (linhas, cards, carrinho). Nos nichos com botão em pílula, usar o raio de botão
  // em caixas as transformava em ovais; usa o raio do card limitado a 14px. Nos demais, segue o controle.
  function boxRadiusFor(ds) {
    if (!ds) return '8px';
    const control = String(ds.controlRadius || '8px');
    if (!/^\d+(\.\d+)?px$/.test(control) || parseFloat(control) < 999) return control;
    const card = String(ds.cardRadius || '12px');
    const px = /^\d+(\.\d+)?px$/.test(card) ? parseFloat(card) : 12;
    return `${Math.min(px, 14)}px`;
  }

  return {
    boxRadiusFor,
    CATEGORY_DESIGN_SYSTEMS,
    getDesignSystemForCategory,
    resolveBrandColors,
  };
}));
