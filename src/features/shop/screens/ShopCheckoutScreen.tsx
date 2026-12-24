import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import {
  AppButton,
  AppHeader,
  AppIcon,
  AppInputField,
  AppPaymentCountdown,
  AppStampIn,
} from '@jujistu/ui';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { formatVnd } from '../data/shop-selectors';
import { useShopCheckout } from '../hooks/use-shop-checkout';
import type { IOrder } from '../types/shop.types';

// Số điện thoại Việt Nam: bắt đầu bằng 0 hoặc +84, theo sau 9-10 chữ số
const PHONE_PATTERN = /^(0|\+84)\d{9,10}$/;

export interface IShopCheckoutScreenProps {
  readonly onBack: () => void;
  /** Thanh toán đơn chưa trả có sẵn này thay vì đặt đơn từ giỏ hàng. */
  readonly orderCode?: string;
  /** Tên và số điện thoại từ hồ sơ, điền sẵn khi người dùng chưa có đơn nào. */
  readonly defaultName?: string;
  readonly defaultPhone?: string;
}

type TResultCopy = {
  readonly icon: 'check' | 'clock' | 'shoppingBag';
  readonly title: string;
  readonly note: string;
};

/** Chọn icon, tiêu đề và ghi chú hiển thị cho kết quả đơn theo trạng thái. */
function resultCopy(order: IOrder): TResultCopy {
  if (order.status === 'PENDING_PAYMENT') {
    return {
      icon: 'clock',
      title: 'Chưa nhận được thanh toán',
      note: 'Nếu bạn đã chuyển tiền, đơn sẽ tự cập nhật sau ít phút. Bạn có thể thanh toán lại khi đơn còn hạn.',
    };
  }
  if (order.status === 'CANCELLED') {
    return {
      icon: 'shoppingBag',
      title: 'Đơn đã hủy',
      note: order.cancelReason ?? 'Đơn hàng đã bị hủy hoặc hết hạn thanh toán.',
    };
  }
  return {
    icon: 'check',
    title: 'Thanh toán thành công',
    note: 'Cảm ơn bạn. Chúng tôi sẽ duyệt và chuẩn bị đơn hàng sớm nhất.',
  };
}

/** Khối trạng thái căn giữa có vòng stamp; các nút hành động truyền qua children và ghim phía dưới. */
function StatusLayout({
  icon,
  title,
  note,
  expiresAt,
  testID,
  children,
}: {
  readonly icon: TResultCopy['icon'] | 'spinner';
  readonly title: string;
  readonly note: string;
  readonly expiresAt?: string;
  readonly testID: string;
  readonly children?: React.ReactNode;
}) {
  return (
    <View style={styles.flex} testID={testID}>
      <View style={styles.statusBody}>
        <AppStampIn>
          <View style={styles.ring}>
            {icon === 'spinner' ? (
              <ActivityIndicator color={semanticColors.text.accent} />
            ) : (
              <AppIcon
                accessible={false}
                color={semanticColors.text.accent}
                name={icon}
                size={36}
              />
            )}
          </View>
        </AppStampIn>
        <Text accessibilityRole="header" style={styles.statusTitle}>
          {title}
        </Text>
        <Text style={styles.statusNote}>{note}</Text>
        {expiresAt ? <AppPaymentCountdown expiresAt={expiresAt} /> : null}
      </View>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

/**
 * Màn đặt hàng: form giao hàng, thanh toán SePay trong WebView, rồi trạng thái đơn đã xác nhận.
 * Toàn bộ state nằm trong useShopCheckout.
 */
export function ShopCheckoutScreen({
  onBack,
  orderCode,
  defaultName = '',
  defaultPhone = '',
}: IShopCheckoutScreenProps) {
  const insets = useSafeAreaInsets();
  // Toàn bộ luồng đặt hàng/thanh toán do hook điều khiển; màn hình chỉ giữ state của form
  const checkout = useShopCheckout(orderCode);
  const { lastDelivery } = checkout;
  // null là ô chưa sửa: hiện thông tin của đơn gần nhất, chưa có đơn thì lấy từ hồ sơ
  const [typedName, setFullName] = useState<string | null>(null);
  const [typedPhone, setPhone] = useState<string | null>(null);
  const [typedAddress, setAddress] = useState<string | null>(null);
  const fullName = typedName ?? lastDelivery?.fullName ?? defaultName;
  const phone = typedPhone ?? lastDelivery?.phone ?? defaultPhone;
  const address = typedAddress ?? lastDelivery?.address ?? '';
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { step, cart } = checkout;

  // Kiểm tra form phía client rồi gửi thông tin giao hàng đã chuẩn hoá
  const handleSubmit = () => {
    const normalizedPhone = phone.replace(/\s/g, '');
    if (!fullName.trim() || !address.trim()) {
      setFormError('Vui lòng nhập họ tên và địa chỉ giao hàng');
      return;
    }
    if (!PHONE_PATTERN.test(normalizedPhone)) {
      setFormError('Số điện thoại không hợp lệ');
      return;
    }
    Keyboard.dismiss();
    setFormError(null);
    checkout.submit({
      fullName: fullName.trim(),
      phone: normalizedPhone,
      address: address.trim(),
      note: note.trim(),
    });
  };

  // Lỗi form ưu tiên hơn lỗi từ luồng thanh toán; chỉ cho đặt hàng khi giỏ còn món;
  // phần đệm đáy chừa vùng an toàn của thiết bị
  const errorMessage = formError ?? checkout.error;
  const hasItems = (cart?.lines.length ?? 0) > 0;
  const bottomPad = { paddingBottom: Math.max(insets.bottom, 16) };

  // Nội dung màn hình theo bước hiện tại của luồng thanh toán
  let body: React.ReactNode;
  if (step.kind === 'paying') {
    // Trang SePay; chặn điều hướng tới URL quay lại để chuyển sang bước xác nhận
    body = (
      <WebView
        onNavigationStateChange={event => checkout.handleNavigation(event.url)}
        onShouldStartLoadWithRequest={request =>
          !checkout.handleNavigation(request.url)
        }
        originWhitelist={['*']}
        renderLoading={() => (
          <View style={styles.webLoading}>
            <ActivityIndicator color={semanticColors.text.accent} />
          </View>
        )}
        source={{ html: step.html }}
        startInLoadingState
        style={styles.web}
        testID="shop-payment-webview"
      />
    );
  } else if (step.kind === 'opening') {
    body = (
      <StatusLayout
        icon="spinner"
        note="Vui lòng chờ trong giây lát"
        testID="shop-opening"
        title="Đang mở trang thanh toán"
      />
    );
  } else if (step.kind === 'confirming') {
    body = (
      <StatusLayout
        icon="spinner"
        note="Vui lòng giữ màn hình này, việc xác nhận mất vài giây"
        testID="shop-confirming"
        title="Đang xác nhận thanh toán"
      />
    );
  } else if (step.kind === 'result') {
    // Kết quả: đơn còn chờ thanh toán cho phép thanh toán lại hoặc huỷ
    const copy = resultCopy(step.order);
    const pending = step.order.status === 'PENDING_PAYMENT';
    body = (
      <StatusLayout
        expiresAt={pending ? step.order.expiresAt : undefined}
        icon={copy.icon}
        note={checkout.error ?? copy.note}
        testID="shop-result"
        title={copy.title}
      >
        <View style={bottomPad}>
          {pending ? (
            <View style={styles.actionStack}>
              <AppButton
                disabled={checkout.busy}
                label="Thanh toán lại"
                onPress={checkout.retryPayment}
                size="lg"
              />
              <AppButton
                appearance="soft"
                disabled={checkout.busy}
                label="Hủy đơn"
                onPress={checkout.cancel}
                size="lg"
                variant="secondaryDark"
              />
            </View>
          ) : (
            <AppButton
              label={step.order.status === 'CANCELLED' ? 'Về Shop' : 'Xong'}
              onPress={onBack}
              size="lg"
            />
          )}
        </View>
      </StatusLayout>
    );
  } else {
    // Bước form giao hàng kèm tóm tắt giỏ hàng
    body = (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.section}>Thông tin giao hàng</Text>
          <AppInputField
            accessibilityLabel="Họ và tên người nhận"
            leadingIcon="user"
            onChangeText={v => {
              setFullName(v);
              setFormError(null);
            }}
            placeholder="Họ và tên người nhận"
            size="md"
            value={fullName}
          />
          <AppInputField
            accessibilityLabel="Số điện thoại người nhận"
            keyboardType="phone-pad"
            leadingIcon="phone"
            onChangeText={v => {
              setPhone(v);
              setFormError(null);
            }}
            placeholder="Số điện thoại"
            size="md"
            value={phone}
          />
          <AppInputField
            accessibilityLabel="Địa chỉ giao hàng"
            leadingIcon="mapPin"
            onChangeText={v => {
              setAddress(v);
              setFormError(null);
            }}
            placeholder="Địa chỉ giao hàng"
            size="md"
            value={address}
          />
          <AppInputField
            accessibilityLabel="Ghi chú (không bắt buộc)"
            onChangeText={setNote}
            placeholder="Ghi chú (không bắt buộc)"
            size="md"
            value={note}
          />
          {errorMessage ? (
            <Text accessibilityLiveRegion="polite" style={styles.error}>
              {errorMessage}
            </Text>
          ) : null}

          {cart ? (
            <View style={styles.summary}>
              <Text style={styles.section}>Đơn hàng</Text>
              {cart.lines.map(line => (
                <View key={line.variantId} style={styles.row}>
                  <Text numberOfLines={1} style={styles.rowLabel}>
                    {line.productName} · {line.variantName} × {line.quantity}
                  </Text>
                  <Text style={styles.rowValue}>
                    {formatVnd(line.lineTotal)}
                  </Text>
                </View>
              ))}
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Vận chuyển</Text>
                <Text style={styles.rowValue}>
                  {formatVnd(cart.shippingFee)}
                </Text>
              </View>
              <View style={[styles.row, styles.totalRow]}>
                <Text style={styles.totalLabel}>Tổng cộng</Text>
                <Text style={styles.total} testID="shop-checkout-total">
                  {formatVnd(cart.total)}
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>
        <View style={[styles.footer, bottomPad]}>
          <AppButton
            beltTip
            disabled={!hasItems}
            label={cart ? `Đặt hàng · ${formatVnd(cart.total)}` : 'Đặt hàng'}
            loading={checkout.busy}
            onPress={handleSubmit}
            size="lg"
          />
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title="Thanh toán"
      />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  flex: { flex: 1 },
  web: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  webLoading: {
    bottom: 0,
    left: 0,
    position: 'absolute',
    right: 0,
    top: 0,
    alignItems: 'center',
    backgroundColor: semanticColors.background.canvas,
    justifyContent: 'center',
  },
  form: { gap: 12, padding: spacing.gutter, paddingBottom: 24 },
  footer: {
    borderTopColor: semanticColors.border.subtle,
    borderTopWidth: 1,
    paddingHorizontal: spacing.gutter,
    paddingTop: 12,
  },
  section: {
    ...dsTypography.overline,
    color: semanticColors.text.tertiary,
    marginTop: 4,
  },
  error: { ...dsTypography.body, color: semanticColors.text.error },
  summary: {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
    marginTop: 8,
    padding: 16,
  },
  row: {
    alignItems: 'baseline',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  rowLabel: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    flex: 1,
    fontSize: 13,
  },
  rowValue: { ...dsTypography.counter, color: semanticColors.text.primary },
  totalRow: {
    borderTopColor: semanticColors.stitch.color,
    borderTopWidth: 1,
    paddingTop: 12,
  },
  totalLabel: {
    ...dsTypography.bodyStrong,
    color: semanticColors.text.primary,
  },
  total: {
    ...dsTypography.counter,
    color: semanticColors.text.primary,
    fontSize: 20,
    lineHeight: 22,
  },
  statusBody: {
    alignItems: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  ring: {
    alignItems: 'center',
    borderColor: semanticColors.border.accent,
    borderRadius: 48,
    borderWidth: 3,
    height: 96,
    justifyContent: 'center',
    marginBottom: 8,
    width: 96,
  },
  statusTitle: {
    ...dsTypography.title,
    color: semanticColors.text.primary,
    textAlign: 'center',
  },
  statusNote: {
    ...dsTypography.body,
    color: semanticColors.text.secondary,
    textAlign: 'center',
  },
  actions: { paddingHorizontal: spacing.gutter },
  actionStack: { gap: 10 },
});
