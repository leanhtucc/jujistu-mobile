/**
 * Màn đăng ký: họ tên, email, số điện thoại (tuỳ chọn), mật khẩu và đồng ý điều khoản.
 * RegisterScreen -> useRegister -> signIn (register, login, lưu token, GET /me); thành công thì app shell rời auth stack sang Home (không có bước OTP vì backend không có).
 * Pháp lý: nút gửi bị khoá đến khi người dùng tự tick đồng ý (không tick sẵn) và chính sách đọc được trong sheet (Luật 91/2025).
 */
import {
  getResponsiveContentWidth,
  useResponsive,
} from '@jujistu/shared/constants/responsive';
import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppButton, AppCheckbox, AppInputField } from '@jujistu/ui';
import React, { useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthHero } from '../components/AuthHero';
import { PrivacyPolicySheet } from '../components/PrivacyPolicySheet';
import { useRegister } from '../hooks/use-register';

type TRegisterScreenProps = {
  onLogin?: () => void;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Cùng quy tắc với register DTO của identity API
const PHONE_PATTERN = /^\+?[0-9]{8,15}$/;
const PASSWORD_MIN = 8;
// API giới hạn mật khẩu 72 byte (bcrypt) nên đếm byte chứ không đếm ký tự
const PASSWORD_MAX_BYTES = 72;

/** Độ dài UTF-8 tính bằng byte, không dùng TextEncoder vì type lib của RN không có. */
function utf8Length(value: string): number {
  let bytes = 0;
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0;
    bytes += code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
  }
  return bytes;
}

/** Kiểm tra email, số điện thoại và mật khẩu theo thứ tự; trả về câu lỗi đầu tiên hoặc null nếu hợp lệ. */
function validate(fields: {
  email: string;
  phone: string;
  password: string;
}): string | null {
  if (!EMAIL_PATTERN.test(fields.email)) {
    return 'Định dạng email không đúng. Vui lòng kiểm tra lại';
  }
  if (fields.phone && !PHONE_PATTERN.test(fields.phone)) {
    return 'Số điện thoại không hợp lệ (8–15 chữ số)';
  }
  if (fields.password.length < PASSWORD_MIN) {
    return `Mật khẩu cần ít nhất ${PASSWORD_MIN} ký tự`;
  }
  if (utf8Length(fields.password) > PASSWORD_MAX_BYTES) {
    return 'Mật khẩu quá dài. Vui lòng dùng tối đa 72 ký tự';
  }
  return null;
}

/** Màn đăng ký: thu thập các trường, kiểm tra phía client rồi tạo tài khoản. */
export function RegisterScreen({ onLogin }: TRegisterScreenProps) {
  const responsive = useResponsive();
  const contentWidth = getResponsiveContentWidth(responsive);
  // State form, trạng thái đồng ý và kết quả đăng ký từ hook
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [consent, setConsent] = useState(false);
  const [policyVisible, setPolicyVisible] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const { register, isSubmitting, error, clearError } = useRegister();
  const errorMessage = validationError ?? error?.message;

  // Chỉ cho gửi khi đã đồng ý, điền các trường bắt buộc và không đang gửi
  const canSubmit =
    consent &&
    fullName.trim().length > 0 &&
    email.trim().length > 0 &&
    password.length > 0 &&
    !isSubmitting;

  // Chuẩn hoá và kiểm tra dữ liệu rồi gọi register
  const handleSubmit = async () => {
    if (!canSubmit) {
      return;
    }
    Keyboard.dismiss();
    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.replace(/\s/g, '');
    const problem = validate({
      email: normalizedEmail,
      phone: normalizedPhone,
      password,
    });
    if (problem) {
      setValidationError(problem);
      return;
    }

    setValidationError(null);
    try {
      await register({
        email: normalizedEmail,
        fullName: fullName.trim(),
        password,
        phone: normalizedPhone || undefined,
      });
    } catch {
      // Lỗi đã nằm trong state của hook, màn hình đọc qua `error`
    }
  };

  // Khi người dùng gõ lại thì xoá lỗi cũ (validation và lỗi từ API)
  const handleChange = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    if (validationError) setValidationError(null);
    if (error) clearError();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AuthHero compact />
          <View style={[styles.form, { width: contentWidth }]}>
            <Text accessibilityRole="header" style={styles.heading}>
              Tạo tài khoản
            </Text>
            <View style={styles.field}>
              <AppInputField
                accessibilityLabel="Họ và tên"
                autoCapitalize="words"
                autoComplete="name"
                error={Boolean(errorMessage)}
                leadingIcon="user"
                onChangeText={handleChange(setFullName)}
                placeholder="Họ và tên"
                size="md"
                value={fullName}
              />
              <AppInputField
                accessibilityLabel="Email"
                autoCapitalize="none"
                autoComplete="email"
                error={Boolean(errorMessage)}
                keyboardType="email-address"
                leadingIcon="mail"
                onChangeText={handleChange(setEmail)}
                placeholder="Email"
                size="md"
                value={email}
              />
              <AppInputField
                accessibilityLabel="Số điện thoại (không bắt buộc)"
                autoComplete="tel"
                error={Boolean(errorMessage)}
                keyboardType="phone-pad"
                leadingIcon="phone"
                onChangeText={handleChange(setPhone)}
                placeholder="Số điện thoại (không bắt buộc)"
                size="md"
                value={phone}
              />
              <AppInputField
                accessibilityLabel="Mật khẩu"
                autoCapitalize="none"
                autoComplete="new-password"
                error={Boolean(errorMessage)}
                leadingIcon="lock"
                onChangeText={handleChange(setPassword)}
                onSubmitEditing={handleSubmit}
                placeholder="Mật khẩu (tối thiểu 8 ký tự)"
                returnKeyType="go"
                secureTextEntry
                size="md"
                value={password}
              />
              {errorMessage ? (
                <Text accessibilityLiveRegion="polite" style={styles.error}>
                  {errorMessage}
                </Text>
              ) : null}
            </View>

            {/* vn-law-check: Điều 9 Luật 91/2025/QH15 & NĐ 356/2025: không bao giờ tick sẵn ô đồng ý */}
            <View style={styles.consentRow}>
              <AppCheckbox
                accessibilityLabel="Đồng ý điều khoản và chính sách bảo vệ dữ liệu cá nhân"
                checked={consent}
                onValueChange={setConsent}
                size="sm"
              />
              <Text style={styles.consentText}>
                Tôi đồng ý với{' '}
                <Text
                  accessibilityRole="link"
                  onPress={() => setPolicyVisible(true)}
                  style={styles.consentLink}
                >
                  Điều khoản & Chính sách bảo vệ dữ liệu cá nhân
                </Text>
              </Text>
            </View>

            <AppButton
              accessibilityLabel="Đăng ký"
              containerStyle={styles.button}
              disabled={!canSubmit}
              label="Đăng Ký"
              labelStyle={styles.buttonLabel}
              loading={isSubmitting}
              onPress={handleSubmit}
              size="md"
            />

            {onLogin ? (
              <Pressable
                accessibilityLabel="Quay lại đăng nhập"
                accessibilityRole="button"
                hitSlop={8}
                onPress={onLogin}
                style={styles.loginLink}
              >
                <Text style={styles.loginText}>
                  Đã có tài khoản?{' '}
                  <Text style={styles.loginAction}>Đăng nhập</Text>
                </Text>
              </Pressable>
            ) : null}

            <Text style={styles.operatorInfo}>
              Đơn vị vận hành: JUJISTU Vietnam · support@jujistu.vn
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <PrivacyPolicySheet
        onClose={() => setPolicyVisible(false)}
        visible={policyVisible}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  button: {
    width: '100%',
  },
  buttonLabel: {
    fontSize: 18,
    lineHeight: 24,
  },
  consentLink: {
    color: semanticColors.text.primary,
    textDecorationLine: 'underline',
  },
  consentRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  consentText: {
    color: semanticColors.text.secondary,
    flex: 1,
    fontFamily: fontFamilies.primary.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  content: {
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  error: {
    color: semanticColors.text.error,
    fontFamily: fontFamilies.primary.regular,
    fontSize: 14,
    lineHeight: 20,
    marginLeft: 4,
  },
  field: {
    gap: 12,
  },
  form: {
    gap: 18,
    marginTop: 24,
    width: '100%',
  },
  heading: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.primary.bold,
    fontSize: 22,
    lineHeight: 28,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  loginAction: {
    color: semanticColors.text.primary,
    textDecorationLine: 'underline',
  },
  loginLink: {
    alignItems: 'center',
  },
  loginText: {
    color: semanticColors.text.secondary,
    fontFamily: fontFamilies.primary.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  operatorInfo: {
    color: semanticColors.text.tertiary,
    fontSize: 10,
    textAlign: 'center',
  },
  safeArea: {
    flex: 1,
  },
});
