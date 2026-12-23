import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { componentTypography } from '@jujistu/shared/theme';

import { AppBeltTip, BELT_TIP_WIDTH } from './app-belt-tip';
import { AppIcon } from './icon';
import { PrimaryGradientFill } from '../utils/primary-gradient-fill';
import {
  resolveAppButtonSizeRecipe,
  resolveAppButtonVisualRecipe,
} from './button-theme';
import type { IButtonProps } from './button.types';

/** Nút bấm chuẩn của design system; `loading`/`disabled` đều chặn onPress và báo trạng thái cho accessibility. */
export function AppButton({
  label,
  variant = 'primary',
  appearance = 'filled',
  size = 'md',
  icon,
  iconPosition = 'leading',
  disabled = false,
  loading = false,
  beltTip = false,
  onPress,
  accessibilityLabel,
  containerStyle,
  labelStyle,
}: IButtonProps) {
  // Tính recipe kích thước và gộp loading vào trạng thái không bấm được
  const hasIcon = icon !== undefined;
  const sizeRecipe = resolveAppButtonSizeRecipe(size, hasIcon);
  const unavailable = disabled || loading;

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      accessibilityState={
        loading ? { busy: true, disabled: true } : { disabled }
      }
      disabled={unavailable}
      onPress={unavailable ? undefined : onPress}
      style={containerStyle}
    >
      {({ pressed }) => {
        // Recipe màu/viền phụ thuộc trạng thái pressed nên tính trong render prop
        const visualRecipe = resolveAppButtonVisualRecipe(
          variant,
          unavailable,
          appearance,
          pressed,
        );
        const renderedIcon = hasIcon ? (
          <AppIcon
            accessible={false}
            color={visualRecipe.foregroundColor}
            name={icon}
            size={sizeRecipe.iconSize}
          />
        ) : null;

        return (
          <View
            style={[
              styles.surface,
              {
                backgroundColor: visualRecipe.backgroundColor,
                borderColor: visualRecipe.borderColor,
                borderRadius: sizeRecipe.borderRadius,
                borderWidth: visualRecipe.borderWidth ?? 0,
                height: sizeRecipe.height,
                opacity: visualRecipe.opacity,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              },
            ]}
          >
            {/* Nền gradient và đầu đai chỉ dùng cho biến thể có gradient */}
            {visualRecipe.gradient ? (
              <PrimaryGradientFill tone="button" />
            ) : null}
            {beltTip && visualRecipe.gradient ? <AppBeltTip /> : null}
            <View
              style={[
                styles.content,
                {
                  gap: sizeRecipe.gap,
                  paddingHorizontal: sizeRecipe.paddingHorizontal,
                  // Chừa chỗ bên phải cho đầu đai để chữ không bị che
                  paddingRight:
                    beltTip && visualRecipe.gradient
                      ? sizeRecipe.paddingHorizontal + BELT_TIP_WIDTH
                      : sizeRecipe.paddingHorizontal,
                  paddingVertical: sizeRecipe.paddingVertical,
                },
              ]}
            >
              {/* Đang loading thì spinner thay icon đứng trước */}
              {loading ? (
                <ActivityIndicator
                  color={visualRecipe.foregroundColor}
                  size="small"
                />
              ) : iconPosition === 'leading' ? (
                renderedIcon
              ) : null}
              <Text
                numberOfLines={1}
                style={[
                  componentTypography.button,
                  styles.label,
                  { color: visualRecipe.foregroundColor },
                  labelStyle,
                ]}
              >
                {label}
              </Text>
              {!loading && iconPosition === 'trailing' ? renderedIcon : null}
            </View>
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    position: 'relative',
    zIndex: 1,
  },
  label: {
    includeFontPadding: true,
  },
  surface: {
    overflow: 'hidden',
    position: 'relative',
  },
});
