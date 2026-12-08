import { toAuthError } from '../src/features/auth/hooks/auth-error-message';

describe('toAuthError', () => {
  it('maps a duplicate email on register to a sign-in hint', () => {
    expect(toAuthError(new Error('EMAIL_EXISTS'), 'register').message).toBe(
      'Email này đã được đăng ký. Vui lòng đăng nhập',
    );
  });

  it('falls back per action for unknown codes', () => {
    expect(toAuthError(new Error('???'), 'register').message).toBe(
      'Không thể đăng ký. Email có thể đã được sử dụng',
    );
    expect(toAuthError(new Error('???')).message).toBe(
      'Không thể đăng nhập. Vui lòng thử lại',
    );
  });
});
