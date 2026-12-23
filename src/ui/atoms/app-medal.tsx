import React from 'react';
import { Image } from 'react-native';

export type TMedalMetal = 'gold' | 'silver' | 'bronze';

export interface IMedalProps {
  readonly metal: TMedalMetal;
  /** Chiều cao ảnh (px); bề ngang theo tỉ lệ ảnh gốc. */
  readonly size?: number;
}

const SOURCES = {
  gold: require('../../../assets/image/brand/medal-gold.png'),
  silver: require('../../../assets/image/brand/medal-silver.png'),
  bronze: require('../../../assets/image/brand/medal-bronze.png'),
} as const;

// Tỉ lệ ngang/dọc của ảnh huy chương
const MEDAL_RATIO = 162 / 144;

/** Huy chương của hạng 1-3; hạng khác trả về null. */
export function medalForRank(rank: number): TMedalMetal | null {
  if (rank === 1) return 'gold';
  if (rank === 2) return 'silver';
  return rank === 3 ? 'bronze' : null;
}

/** Huy chương theo nhãn viết tắt (`HCV`, `HCB`, `HCĐ`); nhãn khác trả về null. */
export function medalForLabel(label: string): TMedalMetal | null {
  if (label === 'HCV') return 'gold';
  if (label === 'HCB') return 'silver';
  return label === 'HCĐ' ? 'bronze' : null;
}

/** Ảnh huy chương Đại hội. Trình đọc màn hình bỏ qua ảnh, nơi dùng tự ghi loại huy chương vào nhãn. */
export function AppMedal({ metal, size = 24 }: IMedalProps) {
  return (
    <Image
      accessibilityElementsHidden
      accessibilityIgnoresInvertColors
      accessible={false}
      importantForAccessibility="no"
      resizeMode="contain"
      source={SOURCES[metal]}
      style={{ height: size, width: size * MEDAL_RATIO }}
      testID={`app-medal-${metal}`}
    />
  );
}
