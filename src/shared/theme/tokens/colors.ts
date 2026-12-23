export const primitiveColors = {
  // Màu gốc theme Đại hội X - 2026, cùng giá trị với `tokens-dai-hoi.css` của BaseWeb-Jujitsu.
  // 500, 550, 750, 800 và `*.900` của cyan, rose là giá trị suy ra (web pha bằng color-mix).
  navy: {
    500: '#31457E',
    550: '#263D7F',
    600: '#1F3573',
    700: '#172A63',
    750: '#142557',
    800: '#111E47',
    900: '#0B1A45',
  },

  royal: {
    500: '#0B40DC',
    700: '#0830A8',
    900: '#06217A',
  },

  ice: {
    0: '#F5F8FF',
    100: '#D3DCF5',
    200: '#C0CAE6',
    300: '#BFE3FF',
  },

  cyan: {
    300: '#5FE0FF',
    500: '#2FD0FF',
    600: '#2FA8FF',
    900: '#224E89',
  },

  rose: {
    300: '#FFA3A8',
    900: '#433367',
  },

  /** Sáu màu của logo Đại hội; `redSolid` là đỏ pha đậm để mang chữ trắng. */
  brand: {
    red: '#FF2B2B',
    redSolid: '#C72222',
    orange: '#FF7A00',
    yellow: '#FFD200',
    green: '#22C03C',
    cyan: '#2FD0FF',
    blue: '#2F5BD8',
  },

  neutral: {
    0: '#FFFFFF',
    550: '#434343',
  },

  gi: {
    100: '#EFEAE1',
    300: '#CFC7BA',
  },

  belt: {
    white: '#EFEAE1',
    blue: '#2F5DA8',
    purple: '#6C3FA3',
    brown: '#6E4529',
    black: '#0A0A0A',
    barColor: '#D42A1E',
    barDefault: '#0A0A0A',
  },

  alpha: {
    line: 'rgba(160, 190, 255, 0.27)',
    lineSoft: 'rgba(160, 190, 255, 0.17)',
    lineStrong: 'rgba(160, 190, 255, 0.40)',
    cyan35: 'rgba(47, 208, 255, 0.35)',
    cyan55: 'rgba(47, 208, 255, 0.55)',
    navy45: 'rgba(3, 14, 60, 0.45)',
    navy80: 'rgba(6, 13, 38, 0.80)',
    black40: 'rgba(0, 0, 0, 0.40)',
  },
} as const;

export type TPrimitiveColors = typeof primitiveColors;
