import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { radius } from '@jujistu/shared/theme';

import { PrimaryGradientFill } from '../utils/primary-gradient-fill';
import { resolveAppButtonVisualRecipe } from './button-theme';
import { AppIcon } from './icon';
import type { IIconButtonProps, TIconButtonSize } from './icon-button.types';

// Kích thước nút, icon và vùng hitSlop mở rộng cho từng size (nút nhỏ có hitSlop lớn hơn để dễ chạm)
const sizeRecipes: Record<
  TIconButtonSize,
  { control: number; icon: number; hitSlop: number }
> = {
  sm: { control: 40, icon: 16, hitSlop: 4 },
  md: { control: 44, icon: 20, hitSlop: 2 },
  lg: { control: 56, icon: 24, hitSlop: 0 },
};

/** Nút chỉ có icon; `loading`/`disabled` đều chặn onPress, loading thay icon bằng spinner. */
export function AppIconButton({
  icon,
  accessibilityLabel,
  onPress,
  size = 'md',
  variant = 'primary',
  appearance = 'filled',
  disabled = false,
  loading = false,
  shape = 'square',
  containerStyle,
}: IIconButtonProps) {
  // Loading được xem như disabled khi xử lý nhấn
  const unavailable = disabled || loading;
  const sizeRecipe = sizeRecipes[size];

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: unavailable }}
      disabled={unavailable}
      hitSlop={sizeRecipe.hitSlop}
      onPress={unavailable ? undefined : onPress}
      style={containerStyle}
    >
      {({ pressed }) => {
        // Màu/viền phụ thuộc trạng thái pressed nên tính trong render prop
        const visualRecipe = resolveAppButtonVisualRecipe(
          variant,
          unavailable,
          appearance,
          pressed,
        );

        return (
          <View
            style={[
              styles.surface,
              {
                backgroundColor: visualRecipe.backgroundColor,
                borderColor: visualRecipe.borderColor,
                borderRadius: shape === 'pill' ? radius.full : radius.xs,
                borderWidth: visualRecipe.borderWidth ?? 0,
                height: sizeRecipe.control,
                opacity: visualRecipe.opacity,
                transform: [{ scale: pressed ? 0.92 : 1 }],
                width: sizeRecipe.control,
              },
            ]}
          >
            {visualRecipe.gradient ? (
              <PrimaryGradientFill tone="button" />
            ) : null}
            {loading ? (
              <ActivityIndicator
                color={visualRecipe.foregroundColor}
                size="small"
              />
            ) : (
              <AppIcon
                accessible={false}
                color={visualRecipe.foregroundColor}
                name={icon}
                size={sizeRecipe.icon}
              />
            )}
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  surface: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
