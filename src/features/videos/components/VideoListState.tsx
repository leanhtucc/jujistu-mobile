import { semanticColors, typography } from '@jujistu/shared/theme';
import { AppButton } from '@jujistu/ui';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

export interface IVideoListStateProps {
  readonly emptyText: string;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly onRetry: () => void;
}

/** Trạng thái thay cho nội dung video: đang tải, lỗi (có nút thử lại) hoặc không có dữ liệu. */
export function VideoListState({
  emptyText,
  isLoading,
  isError,
  onRetry,
}: IVideoListStateProps) {
  return (
    <View style={styles.root}>
      {isLoading ? (
        <ActivityIndicator
          accessibilityLabel="Đang tải video"
          color={semanticColors.text.accent}
        />
      ) : (
        <Text accessibilityRole="alert" style={styles.text}>
          {isError ? 'Không tải được video.' : emptyText}
        </Text>
      )}
      {isError ? (
        <AppButton label="Thử lại" onPress={onRetry} size="md" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexGrow: 1,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  text: {
    ...typography.body.md,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
});
