import { dsTypography, semanticColors } from '@jujistu/shared/theme';
import {
  AppBottomSheet,
  AppButton,
  AppIcon,
  AppPressable,
  AppToggle,
} from '@jujistu/ui';
import React from 'react';
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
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
  /** Không truyền hoặc máy không hỗ trợ thì ẩn công tắc thông báo đẩy. */
  readonly push?: IPushNotifications;
  readonly onClose: () => void;
  readonly onSelect: (item: INotificationItem) => void;
}

/** Câu mô tả dưới công tắc: đang nhận tin của những giải nào. */
function describePush({ isEnabled, selectedCount }: IPushNotifications) {
  if (!isEnabled) {
    return 'Báo về máy khi ban tổ chức đăng lịch, kết quả hoặc tin mới.';
  }
  if (selectedCount === null) {
    return 'Đang nhận tin của tất cả giải. Muốn chọn riêng, hãy mở một giải và bấm "Chỉ nhận tin giải này".';
  }
  return selectedCount
    ? `Chỉ nhận tin của ${selectedCount} giải bạn đã chọn.`
    : 'Các giải bạn chọn đã kết thúc nên không còn tin mới.';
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
}: INotificationCenterProps) {
  // Danh sách dài cuộn bên trong sheet, chừa lại phần trên màn hình để chạm đóng
  const { height } = useWindowDimensions();
  const now = Date.now();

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
              <AppPressable
                accessibilityLabel={[item.title, item.body, meta]
                  .filter(Boolean)
                  .join(', ')}
                accessibilityRole="button"
                key={item.id}
                onPress={() => onSelect(item)}
                style={({ pressed }) => [
                  styles.row,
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
          <View style={styles.pushRow}>
            <View style={styles.text}>
              <Text style={styles.title}>Nhận thông báo đẩy</Text>
              <Text style={styles.body}>{describePush(push)}</Text>
            </View>
            <AppToggle
              accessibilityLabel="Nhận thông báo đẩy"
              onValueChange={push.setEnabled}
              value={push.isEnabled}
            />
          </View>
          {push.isEnabled && push.selectedCount !== null ? (
            <AppPressable
              accessibilityRole="button"
              onPress={push.selectAllEvents}
              testID="notification-select-all"
            >
              <Text style={styles.link}>Nhận tin tất cả giải</Text>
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
                phép, rồi bật lại công tắc.
              </Text>
            </AppPressable>
          ) : null}
        </View>
      ) : null}
      {renderContent()}
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'flex-start',
    borderBottomColor: semanticColors.stitch.color,
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  push: {
    borderBottomColor: semanticColors.stitch.color,
    borderBottomWidth: 1,
    gap: 8,
    paddingBottom: 12,
  },
  pushRow: { alignItems: 'center', flexDirection: 'row', gap: 12 },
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
