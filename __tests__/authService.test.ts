import {
  apiRequest,
  AUTH_API_PATHS,
  SKIP_ACCESS_TOKEN_HEADER,
  SKIP_UNAUTHORIZED_HANDLER_HEADER,
} from '@jujistu/shared/services/api';

import {
  deleteAccountApi,
  getCurrentUserApi,
  loginApi,
  logoutApi,
  refreshSessionApi,
  registerApi,
  updateProfileApi,
  uploadAvatarApi,
} from '../src/features/auth/services/auth-service';
import * as A from './__mocks__/data/auth';

jest.mock('@jujistu/shared/services/api', () => {
  const actual = jest.requireActual('@jujistu/shared/services/api');
  return { ...actual, apiRequest: jest.fn() };
});

const mockApi = apiRequest as jest.Mock;

describe('authService (identity API)', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('uses the gateway paths', () => {
    expect(AUTH_API_PATHS).toEqual({
      login: '/api/identity/auth/login',
      register: '/api/identity/auth/register',
      refreshToken: '/api/identity/auth/refresh',
      logout: '/api/identity/auth/logout',
      me: '/api/identity/me',
      avatarSignature: '/api/identity/me/avatar/signature',
    });
  });

  describe('loginApi', () => {
    it('posts email + password without a token and returns the token pair', async () => {
      mockApi.mockResolvedValueOnce(A.makeTokenDto());

      await expect(loginApi(A.LOGIN_CREDENTIALS)).resolves.toEqual(A.TOKENS);

      expect(mockApi).toHaveBeenCalledWith(
        AUTH_API_PATHS.login,
        expect.objectContaining({
          method: 'POST',
          body: A.LOGIN_CREDENTIALS,
          headers: {
            [SKIP_ACCESS_TOKEN_HEADER]: 'true',
            [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true',
          },
        }),
      );
    });

    it('rejects a response with an empty access_token', async () => {
      mockApi.mockResolvedValueOnce(A.RESPONSE_MALFORMED_TOKENS);
      await expect(loginApi(A.LOGIN_CREDENTIALS)).rejects.toThrow(
        'access_token is missing or empty',
      );
    });

    it('propagates a 401 so the hook can show the credentials message', async () => {
      const error = A.makeInvalidCredentialsError();
      mockApi.mockRejectedValueOnce(error);
      await expect(loginApi(A.LOGIN_CREDENTIALS)).rejects.toBe(error);
    });
  });

  describe('registerApi', () => {
    it('sends full_name (and phone when given) and maps the profile back', async () => {
      mockApi.mockResolvedValueOnce(A.makeUserDto(A.USER_SECONDARY));

      await expect(registerApi(A.REGISTER_PAYLOAD)).resolves.toEqual(
        A.USER_SECONDARY,
      );

      expect(mockApi).toHaveBeenCalledWith(
        AUTH_API_PATHS.register,
        expect.objectContaining({
          method: 'POST',
          body: {
            email: A.REGISTER_PAYLOAD.email,
            password: A.REGISTER_PAYLOAD.password,
            full_name: A.REGISTER_PAYLOAD.fullName,
            phone: A.REGISTER_PAYLOAD.phone,
          },
        }),
      );
    });

    it('omits phone when it is not provided', async () => {
      mockApi.mockResolvedValueOnce(A.makeUserDto());
      await registerApi({ ...A.REGISTER_PAYLOAD, phone: undefined });
      expect(mockApi.mock.calls[0][1].body).not.toHaveProperty('phone');
    });
  });

  describe('getCurrentUserApi', () => {
    it('maps full_name to displayName', async () => {
      mockApi.mockResolvedValueOnce(A.makeUserDto());
      await expect(getCurrentUserApi()).resolves.toEqual(A.USER_PRIMARY);
      expect(mockApi).toHaveBeenCalledWith(
        AUTH_API_PATHS.me,
        expect.objectContaining({ method: 'GET' }),
      );
    });

    it('rejects a profile with an empty id', async () => {
      mockApi.mockResolvedValueOnce(A.RESPONSE_MALFORMED_USER);
      await expect(getCurrentUserApi()).rejects.toThrow(
        'id is missing or empty',
      );
    });
  });

  describe('avatar', () => {
    const IMAGE = {
      uri: 'file:///cache/a.jpg',
      type: 'image/jpeg',
      name: 'a.jpg',
    };
    const SIGNATURE = {
      upload_url: 'https://api.cloudinary.com/v1_1/demo/image/upload',
      api_key: '123',
      overwrite: 'true',
      public_id: 'us_1',
      timestamp: 1700000000,
      signature: 'abc',
      max_bytes: 4194304,
    };

    it('gửi file và đúng các trường đã ký, không gửi token hay xử lý 401 của Cloudinary', async () => {
      mockApi.mockResolvedValueOnce(SIGNATURE);
      mockApi.mockResolvedValueOnce({ secure_url: 'https://cdn.test/a.jpg' });
      const append = jest.spyOn(FormData.prototype, 'append');

      await expect(uploadAvatarApi(IMAGE)).resolves.toBe(
        'https://cdn.test/a.jpg',
      );

      expect(Object.fromEntries(append.mock.calls)).toEqual({
        api_key: '123',
        overwrite: 'true',
        public_id: 'us_1',
        timestamp: '1700000000',
        signature: 'abc',
        file: IMAGE,
      });
      append.mockRestore();
      expect(mockApi.mock.calls[1]).toEqual([
        SIGNATURE.upload_url,
        expect.objectContaining({
          skipAuth: true,
          headers: { [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true' },
        }),
      ]);
    });

    it('Cloudinary không trả secure_url thì báo lỗi', async () => {
      mockApi.mockResolvedValueOnce(SIGNATURE);
      mockApi.mockResolvedValueOnce({});
      await expect(uploadAvatarApi(IMAGE)).rejects.toThrow('secure_url');
    });

    it('xóa ảnh gửi avatar_url null, không bị bỏ như trường không đổi', async () => {
      mockApi.mockResolvedValueOnce(A.makeUserDto());
      await updateProfileApi({ avatarUrl: null });
      expect(JSON.stringify(mockApi.mock.calls[0][1].body)).toBe(
        '{"avatar_url":null}',
      );
    });
  });

  describe('refreshSessionApi', () => {
    it('sends refresh_token with both skip headers and returns the rotated pair', async () => {
      mockApi.mockResolvedValueOnce(A.makeTokenDto(A.TOKENS_REFRESHED));

      await expect(refreshSessionApi('old-refresh')).resolves.toEqual(
        A.TOKENS_REFRESHED,
      );

      expect(mockApi).toHaveBeenCalledWith(
        AUTH_API_PATHS.refreshToken,
        expect.objectContaining({
          method: 'POST',
          body: { refresh_token: 'old-refresh' },
          headers: {
            [SKIP_ACCESS_TOKEN_HEADER]: 'true',
            [SKIP_UNAUTHORIZED_HANDLER_HEADER]: 'true',
          },
        }),
      );
    });
  });

  describe('logoutApi', () => {
    it('posts to the logout endpoint and tolerates the empty 204 body', async () => {
      mockApi.mockResolvedValueOnce(undefined);
      await expect(logoutApi()).resolves.toBeUndefined();
      expect(mockApi).toHaveBeenCalledWith(
        AUTH_API_PATHS.logout,
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  describe('deleteAccountApi', () => {
    it('sends DELETE /me and accepts the empty 204 body', async () => {
      mockApi.mockResolvedValueOnce(undefined);
      await expect(deleteAccountApi()).resolves.toBeUndefined();
      expect(mockApi).toHaveBeenCalledWith(AUTH_API_PATHS.me, {
        method: 'DELETE',
      });
    });
  });
});
