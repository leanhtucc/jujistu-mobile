import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import { AppBottomSheet, AppButton, AppIcon, AppPressable } from '@jujistu/ui';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ViewStyle,
} from 'react-native';

import { formatTimeLabel } from '../data/notification-selectors';
import type { IPushNotifications } from '../hooks/use-push-notifications';
import type { INotificationItem } from '../types/notification.types';

export interface INotificationCenterProps {
  readonly visible: boolean;
  readonly items: readonly INotificationItem[];
  readonly isLoading?: boolean;
  readonly isError?: boolean;
  readonly onRetry?: () => void;
  /** Không truyền hoặc máy không hỗ trợ thì ẩn phần theo dõi giải. */
  readonly push?: IPushNotifications;
  readonly onClose: () => void;
  readonly onSelect: (item: INotificationItem) => void;
  readonly onRemove: (item: INotificationItem) => void;
  readonly onRemoveAll: () => void;
  /** Số tin vừa xoá còn hoàn tác được; 0 thì ẩn dòng hoàn tác. */
  readonly undoCount: number;
  readonly onUndoRemove: () => void;
}

/** Bottom sheet liệt kê thông báo, có trạng thái đang tải, lỗi và rỗng. Chỉ hiển thị: việc chọn thông báo báo qua `onSelect`. */
export function NotificationCenter({
  visible,
  items,
  isLoading = false,
  isError = false,
  onRetry,
  push,
  onClose,
  onSelect,
  onRemove,
  onRemoveAll,
  undoCount,
  onUndoRemove,
}: INotificationCenterProps) {
  // Danh sách dài cuộn bên trong sheet, chừa lại phần trên màn hình để chạm đóng
  const { height } = useWindowDimensions();
  const now = Date.now();
  // Đang hỏi lại trước khi xoá hết; đóng bảng thì bỏ câu hỏi
  const [isConfirming, setIsConfirming] = useState(false);
  useEffect(() => {
    if (!visible) setIsConfirming(false);
  }, [visible]);

  // Dòng trên danh sách: hỏi lại khi xoá hết, hoàn tác lần xoá vừa rồi, nút xoá tất cả
  const renderActions = () => {
    if (isConfirming && items.length > 0) {
      return (
        <View style={styles.actions}>
          <Text style={styles.actionText}>Xóa tất cả thông báo?</Text>
          <TextAction label="Hủy" onPress={() => setIsConfirming(false)} />
          <TextAction
            label="Xóa"
            onPress={() => {
              setIsConfirming(false);
              onRemoveAll();
            }}
          />
        </View>
      );
    }
    if (!items.length && !undoCount) {
      return null;
    }
    return (
      <View style={styles.actions}>
        {undoCount ? (
          <>
            <Text accessibilityLiveRegion="polite" style={styles.actionText}>
              {`Đã xóa ${undoCount} thông báo`}
            </Text>
            <TextAction label="Hoàn tác" onPress={onUndoRemove} />
          </>
        ) : (
          <View style={styles.actionText} />
        )}
        {items.length ? (
          <TextAction
            label="Xóa tất cả"
            onPress={() => setIsConfirming(true)}
          />
        ) : null}
      </View>
    );
  };

  const renderContent = () => {
    if (items.length > 0) {
      return (
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: height * 0.65 }}
        >
          {items.map(item => {
            const meta = [item.eventName, formatTimeLabel(item.createdAt, now)]
              .filter(Boolean)
              .join(' · ');
            return (
              <View key={item.id} style={styles.row}>
                <AppPressable
                  accessibilityLabel={[item.title, item.body, meta]
                    .filter(Boolean)
                    .join(', ')}
                  accessibilityRole="button"
                  onPress={() => onSelect(item)}
                  style={({ pressed }) => [
                    styles.rowContent,
                    pressed ? styles.pressed : null,
                  ]}
                  testID={`notification-${item.id}`}
                >
                  <View style={styles.iconBox}>
                    <AppIcon
                      accessible={false}
                      color={semanticColors.text.accent}
                      name={item.icon}
                      size={18}
                    />
                  </View>
                  <View style={styles.text}>
                    <Text style={styles.title}>{item.title}</Text>
                    {/* App chưa có màn đọc thông báo nên nội dung hiện đầy đủ tại đây */}
                    {item.body ? (
                      <Text style={styles.body}>{item.body}</Text>
                    ) : null}
                    <Text style={styles.time}>{meta}</Text>
                  </View>
                </AppPressable>
                {/* Nằm ngoài vùng bấm mở tin để trình đọc màn hình chọn riêng được */}
                <TextAction
                  accessibilityLabel={`Xóa thông báo ${item.title}`}
                  label="Xóa"
                  onPress={() => onRemove(item)}
                  style={styles.remove}
                />
              </View>
            );
          })}
        </ScrollView>
      );
    }
    if (isLoading) {
      return (
        <View style={styles.empty} testID="notification-loading">
          <ActivityIndicator
            accessibilityLabel="Đang tải thông báo"
            color={semanticColors.text.accent}
          />
        </View>
      );
    }
    if (isError) {
      return (
        <View style={styles.empty} testID="notification-error">
          <Text accessibilityRole="alert" style={styles.emptyText}>
            Không tải được thông báo.
          </Text>
          <AppButton label="Thử lại" onPress={() => onRetry?.()} size="md" />
        </View>
      );
    }
    return (
      <View style={styles.empty} testID="notification-empty">
        <Text style={styles.emptyText}>Bạn chưa có thông báo nào</Text>
      </View>
    );
  };

  return (
    <AppBottomSheet
      onClose={onClose}
      testID="notification-center"
      title="Thông báo"
      visible={visible}
    >
      {push?.isSupported ? (
        <View style={styles.push}>
          <Text style={styles.body}>
            {push.followedCount
              ? `Đang theo dõi ${push.followedCount} giải.${
                  push.isBlocked ? '' : ' Có tin mới, máy sẽ báo cho bạn.'
                }`
              : 'Mở một giải và bấm "Theo dõi giải" để nhận tin về máy.'}
          </Text>
          {push.followedCount ? (
            <AppPressable
              accessibilityRole="button"
              onPress={push.unfollowAll}
              testID="notification-unfollow-all"
            >
              <Text style={styles.link}>Bỏ theo dõi tất cả</Text>
            </AppPressable>
          ) : null}
          {push.isBlocked ? (
            <AppPressable
              accessibilityRole="button"
              onPress={() => {
                Linking.openSettings().catch(() => undefined);
              }}
              testID="notification-open-settings"
            >
              <Text style={styles.link}>
                Máy đang chặn thông báo của ứng dụng. Bấm để mở Cài đặt và cho
                phép.
              </Text>
            </AppPressable>
          ) : null}
        </View>
      ) : null}
      {renderActions()}
      {renderContent()}
    </AppBottomSheet>
  );
}

/** Nút dạng chữ trên dòng thao tác của danh sách. */
function TextAction({
  label,
  accessibilityLabel = label,
  onPress,
  style,
}: {
  readonly label: string;
  readonly accessibilityLabel?: string;
  readonly onPress: () => void;
  readonly style?: ViewStyle;
}) {
  return (
    <AppPressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.textAction, style]}
    >
      <Text style={styles.link}>{label}</Text>
    </AppPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'flex-start',
    borderBottomColor: semanticColors.stitch.color,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 4,
  },
  rowContent: {
    alignItems: 'flex-start',
    flex: 1,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  // Đệm thay cho hitSlop để vùng bấm đủ lớn mà không đè lên vùng mở tin
  textAction: { paddingVertical: 12 },
  remove: { paddingLeft: 12 },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 20,
    minHeight: 44,
  },
  actionText: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    flex: 1,
  },
  push: {
    borderBottomColor: semanticColors.stitch.color,
    borderBottomWidth: 1,
    gap: 8,
    paddingBottom: 12,
  },
  link: { ...dsTypography.body, color: semanticColors.text.accent },
  pressed: { opacity: 0.8 },
  iconBox: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surfaceElevated,
    borderRadius: 12,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  text: { flex: 1, gap: 2, minWidth: 0 },
  title: { ...dsTypography.bodyStrong, color: semanticColors.text.primary },
  body: { ...dsTypography.body, color: semanticColors.text.secondary },
  time: { ...dsTypography.counter, color: semanticColors.text.tertiary },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 28 },
  emptyText: { ...dsTypography.body, color: semanticColors.text.secondary },
});
