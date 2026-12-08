import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import {
  AppButton,
  AppHeader,
  AppIcon,
  AppInputField,
  AppStampIn,
} from '@jujistu/ui';
import React, { useEffect, useState } from 'react';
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
import type { Order } from '../types/shop.types';

const PHONE_PATTERN = /^(0|\+84)\d{9,10}$/;

export interface ShopCheckoutScreenProps {
  readonly onBack: () => void;
  /** Delivery fields prefilled from the signed-in profile. */
  readonly defaultName?: string;
  readonly defaultPhone?: string;
}

type ResultCopy = {
  readonly icon: 'check' | 'clock' | 'shoppingBag';
  readonly title: string;
  readonly note: string;
};

function resultCopy(order: Order): ResultCopy {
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

/** Seconds left until the order expires; ticks once a second. */
function useSecondsLeft(expiresAt: string): number {
  const target = Date.parse(expiresAt);
  const calc = () =>
    Number.isNaN(target)
      ? 0
      : Math.max(0, Math.ceil((target - Date.now()) / 1000));
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    const id = setInterval(() => setLeft(calc()), 1000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expiresAt]);
  return left;
}

function PendingCountdown({ expiresAt }: { readonly expiresAt: string }) {
  const left = useSecondsLeft(expiresAt);
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  return (
    <Text
      accessibilityLabel={
        left > 0
          ? `Còn ${mm} phút ${ss} giây để thanh toán`
          : 'Đơn đã hết hạn thanh toán'
      }
      style={styles.statusNote}
      testID="shop-countdown"
    >
      {left > 0 ? `Còn ${mm}:${ss} để thanh toán` : 'Đơn đã hết hạn thanh toán'}
    </Text>
  );
}

/** Centered status block with a stamp ring; actions are passed as children and pinned below. */
function StatusLayout({
  icon,
  title,
  note,
  code,
  expiresAt,
  testID,
  children,
}: {
  readonly icon: ResultCopy['icon'] | 'spinner';
  readonly title: string;
  readonly note: string;
  readonly code?: string;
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
              <ActivityIndicator color={semanticColors.action.primary} />
            ) : (
              <AppIcon
                accessible={false}
                color={semanticColors.action.primary}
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
        {expiresAt ? <PendingCountdown expiresAt={expiresAt} /> : null}
        {code ? (
          <View style={styles.codeChip}>
            <Text style={styles.codeLabel}>Mã đơn</Text>
            <Text selectable style={styles.codeValue}>
              {code}
            </Text>
          </View>
        ) : null}
      </View>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </View>
  );
}

/**
 * Route entry for ordering: delivery form, SePay payment in a WebView, then the confirmed
 * order status. All state lives in useShopCheckout.
 */
export function ShopCheckoutScreen({
  onBack,
  defaultName = '',
  defaultPhone = '',
}: ShopCheckoutScreenProps) {
  const insets = useSafeAreaInsets();
  const checkout = useShopCheckout();
  const [fullName, setFullName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const { step, cart } = checkout;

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

  const errorMessage = formError ?? checkout.error;
  const hasItems = (cart?.lines.length ?? 0) > 0;
  const bottomPad = { paddingBottom: Math.max(insets.bottom, 16) };

  let body: React.ReactNode;
  if (step.kind === 'paying') {
    body = (
      <WebView
        onNavigationStateChange={event => checkout.handleNavigation(event.url)}
        onShouldStartLoadWithRequest={request =>
          !checkout.handleNavigation(request.url)
        }
        originWhitelist={['*']}
        renderLoading={() => (
          <View style={styles.webLoading}>
            <ActivityIndicator color={semanticColors.action.primary} />
          </View>
        )}
        source={{ html: step.html }}
        startInLoadingState
        style={styles.web}
        testID="shop-payment-webview"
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
    const copy = resultCopy(step.order);
    const pending = step.order.status === 'PENDING_PAYMENT';
    body = (
      <StatusLayout
        code={step.order.status === 'CANCELLED' ? undefined : step.order.code}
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
            onChangeText={setFullName}
            placeholder="Họ và tên người nhận"
            size="md"
            value={fullName}
          />
          <AppInputField
            accessibilityLabel="Số điện thoại người nhận"
            keyboardType="phone-pad"
            leadingIcon="phone"
            onChangeText={setPhone}
            placeholder="Số điện thoại"
            size="md"
            value={phone}
          />
          <AppInputField
            accessibilityLabel="Địa chỉ giao hàng"
            leadingIcon="mapPin"
            onChangeText={setAddress}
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
  error: { ...dsTypography.body, color: semanticColors.status.error },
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
    borderColor: semanticColors.action.primary,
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
  codeChip: {
    alignItems: 'center',
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.subtle,
    borderRadius: 12,
    borderWidth: 1,
    gap: 2,
    marginTop: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  codeLabel: { ...dsTypography.overline, color: semanticColors.text.tertiary },
  codeValue: { ...dsTypography.counter, color: semanticColors.text.primary },
  actions: { paddingHorizontal: spacing.gutter },
  actionStack: { gap: 10 },
});
