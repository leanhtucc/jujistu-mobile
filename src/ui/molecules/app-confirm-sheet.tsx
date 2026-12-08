import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fontFamilies, semanticColors } from '@jujistu/shared/theme';

import { AppButton } from '../atoms/app-button';
import { AppBottomSheet } from './app-bottom-sheet';

export interface ConfirmSheetProps {
  readonly visible: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel: string;
  readonly cancelLabel?: string;
  /** Called when the user confirms; the sheet does not close itself. */
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/** Two-button confirmation on the shared bottom sheet (replaces the native Alert dialog). */
export function AppConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Hủy',
  onConfirm,
  onCancel,
}: ConfirmSheetProps) {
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
