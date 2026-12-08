import { dsTypography, semanticColors, spacing } from '@jujistu/shared/theme';
import { AppButton, AppHeader, AppInputField } from '@jujistu/ui';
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
import type { Order } from '../types/shop.types';

const PHONE_PATTERN = /^(0|\+84)\d{9,10}$/;

export interface ShopCheckoutScreenProps {
  readonly onBack: () => void;
  /** Delivery fields prefilled from the signed-in profile. */
  readonly defaultName?: string;
  readonly defaultPhone?: string;
}

function resultCopy(order: Order): { title: string; note: string } {
  if (order.status === 'PENDING_PAYMENT') {
    return {
      title: 'Chưa nhận được thanh toán',
      note: 'Nếu bạn đã trả tiền, đơn sẽ tự cập nhật sau ít phút. Bạn có thể thanh toán lại khi đơn còn hạn.',
    };
  }
  if (order.status === 'CANCELLED') {
    return {
      title: 'Đơn đã hủy',
      note: order.cancelReason ?? 'Đơn hàng đã bị hủy hoặc hết hạn thanh toán.',
    };
  }
  return {
    title: 'Thanh toán thành công',
    note: 'Cảm ơn bạn! Chúng tôi sẽ duyệt và chuẩn bị đơn hàng sớm nhất.',
  };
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
  const { step } = checkout;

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
  const hasItems = (checkout.cart?.lines.length ?? 0) > 0;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <AppHeader
        backAccessibilityLabel="Quay lại"
        onBackPress={onBack}
        title="Thanh toán"
      />
      {step.kind === 'paying' ? (
        <WebView
          onNavigationStateChange={event =>
            checkout.handleNavigation(event.url)
          }
          onShouldStartLoadWithRequest={request =>
            !checkout.handleNavigation(request.url)
          }
          originWhitelist={['*']}
          source={{ html: step.html }}
          startInLoadingState
          testID="shop-payment-webview"
        />
      ) : step.kind === 'confirming' ? (
        <View style={styles.center} testID="shop-confirming">
          <ActivityIndicator color={semanticColors.text.accent} />
          <Text style={styles.note}>Đang xác nhận thanh toán…</Text>
        </View>
      ) : step.kind === 'result' ? (
        <View style={styles.center} testID="shop-result">
          <Text style={styles.title}>{resultCopy(step.order).title}</Text>
          <Text style={styles.note}>{resultCopy(step.order).note}</Text>
          <Text style={styles.code}>Đơn {step.order.code}</Text>
          {step.order.status === 'PENDING_PAYMENT' ? (
            <>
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
            </>
          ) : (
            <AppButton
              label={
                step.order.status === 'CANCELLED' ? 'Quay lại giỏ' : 'Xong'
              }
              onPress={
                step.order.status === 'CANCELLED' ? checkout.reset : onBack
              }
              size="lg"
            />
          )}
          {checkout.error ? (
            <Text style={styles.error}>{checkout.error}</Text>
          ) : null}
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.form}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.title}>Thông tin giao hàng</Text>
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
            {checkout.cart ? (
              <View style={styles.totalRow}>
                <Text style={styles.note}>Tổng cộng (gồm phí ship)</Text>
                <Text style={styles.total} testID="shop-checkout-total">
                  {formatVnd(checkout.cart.total)}
                </Text>
              </View>
            ) : null}
            <AppButton
              beltTip
              disabled={!hasItems}
              label={
                checkout.cart
                  ? `Đặt hàng · ${formatVnd(checkout.cart.total)}`
                  : 'Đặt hàng'
              }
              loading={checkout.busy}
              onPress={handleSubmit}
              size="lg"
            />
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: semanticColors.background.canvas, flex: 1 },
  flex: { flex: 1 },
  form: { gap: 14, padding: spacing.gutter },
  center: {
    alignItems: 'stretch',
    flex: 1,
    gap: 14,
    justifyContent: 'center',
    padding: spacing.gutter,
  },
  title: { ...dsTypography.title, color: semanticColors.text.primary },
  note: { ...dsTypography.body, color: semanticColors.text.secondary },
  code: { ...dsTypography.counter, color: semanticColors.text.tertiary },
  error: { ...dsTypography.body, color: semanticColors.text.accent },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  total: { ...dsTypography.counter, color: semanticColors.text.primary },
});
