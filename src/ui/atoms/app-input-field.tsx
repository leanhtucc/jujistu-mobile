import React, { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Svg, {
  Defs,
  LinearGradient as SvgLinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';

import { componentTypography, primitiveColors } from '@jujistu/shared/theme';

import { AppIcon } from './icon';
import {
  inputFieldFocusedGradient,
  resolveInputFieldSizeRecipe,
  resolveInputFieldVisualRecipe,
  resolveInputVisualState,
} from './input-field-theme';
import type { IInputFieldProps } from './input-field.types';

const FOCUSED_BORDER_GRADIENT_ID = 'input-field-focused-border-gradient';

/** Lớp gradient trắng vẽ phủ làm viền sáng khi ô nhập đang focus. */
function FocusedBorderGradient() {
  return (
    <Svg
      height="100%"
      pointerEvents="none"
      preserveAspectRatio="none"
      style={StyleSheet.absoluteFill}
      viewBox="0 0 1 1"
      width="100%"
    >
      <Defs>
        <SvgLinearGradient
          gradientTransform={[...inputFieldFocusedGradient.transform]}
          gradientUnits="objectBoundingBox"
          id={FOCUSED_BORDER_GRADIENT_ID}
          x1="0"
          x2="1"
          y1="0"
          y2="0"
        >
          {inputFieldFocusedGradient.stops.map(stop => (
            <Stop
              key={stop.offset}
              offset={stop.offset}
              stopColor="#FFFFFF"
              stopOpacity={stop.opacity}
            />
          ))}
        </SvgLinearGradient>
      </Defs>
      <Rect fill={`url(#${FOCUSED_BORDER_GRADIENT_ID})`} height="1" width="1" />
    </Svg>
  );
}

/** Ô nhập văn bản có icon đầu, viền gradient khi focus và nút hiện/ẩn cho trường mật khẩu. */
export function AppInputField({
  value,
  onChangeText,
  placeholder,
  size = 'sm',
  status = 'neutral',
  error = false,
  disabled = false,
  secureTextEntry = false,
  keyboardType,
  autoCapitalize,
  autoComplete,
  accessibilityLabel,
  autoFocus = false,
  onBlur,
  returnKeyType,
  onSubmitEditing,
  containerStyle,
  leadingIcon,
}: IInputFieldProps) {
  const [focused, setFocused] = useState(false);
  // Trường mật khẩu mặc định bị ẩn; nút hiện/ẩn chỉ tồn tại cho trường này
  const [revealed, setRevealed] = useState(false);
  // Tính trạng thái hiển thị và recipe style từ các prop
  const state = resolveInputVisualState({
    error: error || status === 'error',
    focused,
    disabled,
    value,
  });
  const sizeRecipe = resolveInputFieldSizeRecipe(size);
  const visualRecipe = resolveInputFieldVisualRecipe(state);

  return (
    <View style={containerStyle}>
      <View
        style={[
          styles.surface,
          {
            backgroundColor: visualRecipe.borderColor,
            borderRadius: sizeRecipe.borderRadius,
            gap: sizeRecipe.gap,
            height: sizeRecipe.height,
            opacity: visualRecipe.opacity,
          },
        ]}
      >
        {/* Viền là nền của surface, lớp bên trong lùi vào bằng độ dày viền */}
        {visualRecipe.usesFocusedGradient ? <FocusedBorderGradient /> : null}
        <View
          pointerEvents="none"
          style={[
            styles.innerSurface,
            {
              backgroundColor: visualRecipe.backgroundColor,
              borderRadius: sizeRecipe.borderRadius - sizeRecipe.borderWidth,
              bottom: sizeRecipe.borderWidth,
              left: sizeRecipe.borderWidth,
              right: sizeRecipe.borderWidth,
              top: sizeRecipe.borderWidth,
            },
          ]}
        />
        {leadingIcon ? (
          <AppIcon
            accessible={false}
            color={
              state === 'error'
                ? visualRecipe.textColor
                : primitiveColors.neutral[200]
            }
            name={leadingIcon}
            size={20}
            style={styles.leadingIcon}
          />
        ) : null}
        {/* Chỉ cho đổi giá trị và focus khi không disabled */}
        <TextInput
          accessibilityLabel={accessibilityLabel}
          accessibilityState={disabled ? { disabled: true } : undefined}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          keyboardType={keyboardType}
          editable={!disabled}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          onChangeText={disabled ? undefined : onChangeText}
          onSubmitEditing={onSubmitEditing}
          returnKeyType={returnKeyType}
          onFocus={() => {
            if (!disabled) {
              setFocused(true);
            }
          }}
          placeholder={placeholder}
          placeholderTextColor={visualRecipe.placeholderColor}
          secureTextEntry={secureTextEntry && !revealed}
          style={[
            styles.input,
            componentTypography.inputPlaceholder,
            {
              color: visualRecipe.textColor,
              paddingHorizontal: sizeRecipe.paddingHorizontal,
              paddingVertical: sizeRecipe.paddingVertical,
            },
            leadingIcon ? styles.inputWithLeadingIcon : null,
          ]}
          value={value}
        />
        {secureTextEntry && !disabled ? (
          <Pressable
            accessibilityLabel={revealed ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setRevealed(current => !current)}
            style={styles.revealToggle}
          >
            <AppIcon
              accessible={false}
              color={primitiveColors.neutral[200]}
              name={revealed ? 'eyeOff' : 'eye'}
              size={20}
            />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    flexDirection: 'row',
    overflow: 'hidden',
  },
  innerSurface: {
    position: 'absolute',
  },
  input: {
    backgroundColor: 'transparent',
    borderWidth: 0,
    flex: 1,
    margin: 0,
    textAlignVertical: 'center',
  },
  inputWithLeadingIcon: {
    paddingLeft: 0,
  },
  revealToggle: {
    alignSelf: 'center',
    paddingRight: 16,
    zIndex: 1,
  },
  leadingIcon: {
    alignSelf: 'center',
    marginLeft: 16,
    position: 'relative',
    zIndex: 1,
  },
});
