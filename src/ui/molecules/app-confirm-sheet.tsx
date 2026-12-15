import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontFamilies, semanticColors } from '@jujistu/shared/theme';

import { AppButton } from '../atoms/app-button';
import { AppBottomSheet } from './app-bottom-sheet';

export interface IConfirmSheetProps {
  readonly visible: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  /** Gọi khi người dùng xác nhận; sheet không tự đóng. */
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/** Hộp xác nhận hai nút trên bottom sheet dùng chung (thay cho hộp thoại Alert gốc). */
export function AppConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Hủy',
  onConfirm,
  onCancel,
}: IConfirmSheetProps) {
  return (
    <AppBottomSheet
      closeAccessibilityLabel={cancelLabel}
      onClose={onCancel}
      testID="app-confirm-sheet"
      title={title}
      visible={visible}
    >
      <Text style={styles.message}>{message}</Text>
      <View style={styles.actions}>
        <AppButton
          containerStyle={styles.button}
          label={cancelLabel}
          onPress={onCancel}
          size="md"
          variant="secondaryDark"
        />
        <AppButton
          containerStyle={styles.button}
          label={confirmLabel}
          onPress={onConfirm}
          size="md"
        />
      </View>
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  button: {
    flex: 1,
  },
  message: {
    color: semanticColors.text.secondary,
    fontFamily: fontFamilies.primary.regular,
    fontSize: 15,
    lineHeight: 22,
  },
});
