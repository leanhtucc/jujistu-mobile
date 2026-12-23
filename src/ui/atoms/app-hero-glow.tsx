import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { semanticColors, semanticGradients } from '@jujistu/shared/theme';

/** Kiểu bó dải lụa: `corner` ở góc dưới bên phải, `sweep` trải hết bề ngang phần trên. */
export type THeroRibbons = 'corner' | 'sweep';

export interface IHeroGlowProps {
  /** Độ đậm tổng thể của lớp nền, trong khoảng 0..1. */
  readonly intensity?: number;
  /** Vẽ thêm bó dải lụa 6 màu của Đại hội; bỏ trống thì không vẽ. */
  readonly ribbons?: THeroRibbons;
}

// Đường vẽ lấy từ `DaiHoiRibbons` của web, khung 900x620; tên màu trỏ vào `semanticColors.brand`
const RIBBONS = [
  { color: 'red', d: 'M-40 520 C 260 540, 560 400, 940 30', width: 26 },
  { color: 'yellow', d: 'M-40 536 C 260 554, 560 434, 940 86', width: 22 },
  { color: 'cyan', d: 'M-40 552 C 260 568, 560 468, 940 142', width: 18 },
  { color: 'blue', d: 'M-40 568 C 260 582, 560 502, 940 198', width: 18 },
  { color: 'green', d: 'M-40 584 C 260 596, 560 536, 940 254', width: 16 },
  { color: 'orange', d: 'M-40 600 C 260 610, 560 570, 940 310', width: 28 },
] as const;

/** Bó dải lụa 6 màu, mờ dần ở đầu bên trái. */
function HeroRibbons({ placement }: { readonly placement: THeroRibbons }) {
  return (
    <View
      style={placement === 'corner' ? styles.corner : styles.sweep}
      testID="app-hero-ribbons"
    >
      <Svg
        height="100%"
        preserveAspectRatio="xMaxYMax slice"
        viewBox="0 0 900 620"
        width="100%"
      >
        <Defs>
          {RIBBONS.map(({ color }) => (
            <LinearGradient
              gradientUnits="userSpaceOnUse"
              id={`hero-ribbon-${color}`}
              key={color}
              x1="0"
              x2="900"
              y1="0"
              y2="0"
            >
              <Stop
                offset="0.1"
                stopColor={semanticColors.brand[color]}
                stopOpacity="0"
              />
              <Stop
                offset="0.6"
                stopColor={semanticColors.brand[color]}
                stopOpacity="1"
              />
            </LinearGradient>
          ))}
        </Defs>
        {RIBBONS.map(({ color, d, width }) => (
          <Path
            d={d}
            fill="none"
            key={color}
            stroke={`url(#hero-ribbon-${color})`}
            strokeWidth={width}
          />
        ))}
      </Svg>
    </View>
  );
}

/**
 * Nền băng xanh của theme Đại hội, phủ kín parent và nằm dưới nội dung.
 * Mép trên đúng bằng `background.hero` để nối liền với dải sau thanh trạng thái.
 */
export function AppHeroGlow({ intensity = 1, ribbons }: IHeroGlowProps) {
  // Chặn intensity trong 0..1 trước khi dùng làm opacity
  const strength = Math.min(1, Math.max(0, intensity));

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { opacity: strength }]}
      testID="app-hero-glow"
    >
      <Svg height="100%" width="100%">
        <Defs>
          <LinearGradient id="hero-base" x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={semanticGradients.hero.start} />
            <Stop offset="0.55" stopColor={semanticGradients.hero.middle} />
            <Stop offset="1" stopColor={semanticGradients.hero.end} />
          </LinearGradient>
          <RadialGradient
            cx="88%"
            cy="66%"
            fx="88%"
            fy="66%"
            id="hero-glow"
            rx="55%"
            ry="64%"
          >
            <Stop
              offset="0"
              stopColor={semanticColors.brand.cyan}
              stopOpacity="0.4"
            />
            <Stop
              offset="1"
              stopColor={semanticColors.brand.cyan}
              stopOpacity="0"
            />
          </RadialGradient>
        </Defs>
        <Rect fill="url(#hero-base)" height="100%" width="100%" />
        <Rect fill="url(#hero-glow)" height="100%" width="100%" />
      </Svg>
      {ribbons ? <HeroRibbons placement={ribbons} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  corner: {
    bottom: 0,
    height: 56,
    opacity: 0.5,
    position: 'absolute',
    right: 0,
    width: 88,
  },
  sweep: {
    aspectRatio: 900 / 620,
    // Tablet: giữ dải lụa ở góc trên, không tràn xuống vùng chữ và form. Chặn cả hai chiều theo cùng
    // tỉ lệ, vì chỉ chặn bề ngang thì hình bị cắt mất đoạn mờ dần bên trái
    maxHeight: 480 * (620 / 900),
    maxWidth: 480,
    opacity: 0.7,
    position: 'absolute',
    right: 0,
    top: 0,
    width: '100%',
  },
});
