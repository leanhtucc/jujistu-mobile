/**
 * Màn đăng nhập email + mật khẩu qua identity API.
 * LoginScreen -> useLogin -> signIn (login, lưu token, GET /me); thành công thì cache currentUser được seed và app shell rời auth stack sang Home.
 * Chỉ lo nhập liệu, kiểm tra định dạng phía client và nút back phần cứng; không gọi HTTP hay lưu token ở đây.
 */
import {
  getResponsiveContentWidth,
  useResponsive,
} from '@jujistu/shared/constants/responsive';
import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppButton, AppInputField } from '@jujistu/ui';
import React, { useState } from 'react';
import {
  BackHandler,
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
import { useLogin } from '../hooks/use-login';

type TLoginScreenProps = {
  onBack?: () => void;
  onRegister?: () => void;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Màn đăng nhập: nhập email + mật khẩu, kiểm tra định dạng email rồi gọi đăng nhập. */
export function LoginScreen({ onBack, onRegister }: TLoginScreenProps) {
  const responsive = useResponsive();
  const contentWidth = getResponsiveContentWidth(responsive);

  // Nút back phần cứng gọi onBack (nếu có) thay vì thoát app
  React.useEffect(() => {
    if (!onBack) {
      return;
    }
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        onBack();
        return true;
      },
    );
    return () => subscription.remove();
  }, [onBack]);
  // State form và kết quả đăng nhập từ hook
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [policyVisible, setPolicyVisible] = useState(false);
  const { login, isSubmitting, error, clearError } = useLogin();
  const normalizedEmail = email.trim().toLowerCase();
  const errorMessage = validationError ?? error?.message;

  // Kiểm tra email phía client, hợp lệ mới gọi login
  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setValidationError('Định dạng email không đúng. Vui lòng kiểm tra lại');
      return;
    }

    setValidationError(null);
    try {
      await login({ email: normalizedEmail, password });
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

  // Rời ô email thì báo ngay nếu định dạng sai
  const handleBlur = () => {
    if (normalizedEmail.length > 0 && !EMAIL_PATTERN.test(normalizedEmail)) {
      setValidationError('Định dạng email không đúng. Vui lòng kiểm tra lại');
    }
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
        >
          <AuthHero compact />
          <View style={[styles.form, { width: contentWidth }]}>
            <View style={styles.field}>
              <AppInputField
                accessibilityLabel="Email"
                autoCapitalize="none"
                autoComplete="email"
                autoFocus
                error={Boolean(errorMessage)}
                keyboardType="email-address"
                leadingIcon="mail"
                onBlur={handleBlur}
                onChangeText={handleChange(setEmail)}
                placeholder="Email"
                size="md"
                value={email}
              />
              <AppInputField
                accessibilityLabel="Mật khẩu"
                autoCapitalize="none"
                autoComplete="password"
                leadingIcon="lock"
                error={Boolean(errorMessage)}
                onChangeText={handleChange(setPassword)}
                onSubmitEditing={handleSubmit}
                placeholder="Mật khẩu"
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
            <AppButton
              accessibilityLabel="Đăng nhập"
              containerStyle={styles.button}
              disabled={
                email.trim().length === 0 ||
                password.length === 0 ||
                isSubmitting
              }
              label="Đăng Nhập"
              labelStyle={styles.buttonLabel}
              loading={isSubmitting}
              onPress={handleSubmit}
              size="md"
            />

            {onRegister ? (
              <Pressable
                accessibilityLabel="Đăng ký tài khoản mới"
                accessibilityRole="button"
                hitSlop={8}
                onPress={onRegister}
                style={styles.registerLink}
              >
                <Text style={styles.registerText}>
                  Chưa có tài khoản?{' '}
                  <Text style={styles.registerAction}>Đăng ký</Text>
                </Text>
              </Pressable>
            ) : null}

            {/* vn-law-check: Điều 5 khoản 2 42/VBHN-BCT & Luật 91/2025/QH15 */}
            <View style={styles.legalFooter}>
              <Text style={styles.legalNotice}>
                Bằng việc đăng nhập, bạn đồng ý với{' '}
                <Text
                  accessibilityRole="link"
                  onPress={() => setPolicyVisible(true)}
                  style={styles.legalLink}
                >
                  Điều khoản
                </Text>{' '}
                &{' '}
                <Text
                  accessibilityRole="link"
                  onPress={() => setPolicyVisible(true)}
                  style={styles.legalLink}
                >
                  Chính sách bảo vệ dữ liệu cá nhân
                </Text>
              </Text>
              <Text style={styles.operatorInfo}>
                Đơn vị vận hành: JUJISTU Vietnam · support@jujistu.vn
              </Text>
            </View>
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
  legalFooter: {
    alignItems: 'center',
    gap: 4,
    marginTop: 18,
  },
  legalNotice: {
    color: semanticColors.text.tertiary,
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
  registerLink: {
    alignItems: 'center',
  },
  registerText: {
    color: semanticColors.text.secondary,
    fontFamily: fontFamilies.primary.regular,
    fontSize: 14,
    lineHeight: 20,
  },
  registerAction: {
    color: semanticColors.text.primary,
    textDecorationLine: 'underline',
  },
  legalLink: {
    color: semanticColors.text.secondary,
    textDecorationLine: 'underline',
  },
  operatorInfo: {
    color: semanticColors.text.tertiary,
    fontSize: 10,
    marginTop: 4,
    textAlign: 'center',
  },
  buttonLabel: {
    fontSize: 18,
    lineHeight: 24,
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
    marginTop: 32,
    width: '100%',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
});
