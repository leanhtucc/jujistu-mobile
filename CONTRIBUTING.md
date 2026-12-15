# Contributing to JUJISTU

## Before starting

1. Read `README.md`, `docs/adr/0001-project-foundation.md`, and any ADR related to
   the area being changed.
2. Install dependencies with `npm ci`.
3. Confirm the existing tests and checks pass.
4. Define the requirement and acceptance criteria before implementation.

## Branch and pull request rules

- Do not push directly to the protected main branch.
- Use a short-lived branch with a clear `feat/`, `fix/`, `chore/`, or `docs/`
  prefix.
- Keep each pull request focused on one outcome.
- Avoid unrelated cleanup or refactoring.
- Rebase or update the branch with main before final approval.
- Use squash merge after all required checks and reviews pass.

## Commit messages

Format: `type(scope): subject`, enforced by commitlint (`commit-msg` hook and
local `.gitmessage` template).

- `type`: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `chore`, `ci`, `build`,
  `revert`.
- `scope`: the owning area in kebab-case, for example `auth`, `missions`, `shop`,
  `ui`, `shared`, `navigation`, `deps`. Several scopes: `feat(auth,missions): ...`.
- Subject: imperative, about 72 characters, no trailing period.
- Body (when useful): explain why the change was needed and what it affects, not a
  recap of the diff.
- One commit, one logical change. A `feat` or `fix` commit includes its tests.

The `pre-commit` hook runs `lint-staged` (eslint + prettier on staged files). Do not
bypass hooks with `--no-verify`.

## Code comments

Comment viết bằng **tiếng Việt có dấu**; tên hàm, biến, thư viện và thuật ngữ kỹ
thuật (hook, cache, mutation, token, retry…) giữ nguyên tiếng Anh. Mục tiêu: người
mới đọc thân hàm là hiểu luồng xử lý mà không phải hỏi tác giả. Có ba mức:

1. **Đầu file** (screen, hook, service và module không tầm thường): 2–3 dòng nói
   file làm gì, nằm ở đâu trong luồng, phần nào cố ý không làm ở đây.

   ```ts
   /**
    * Luồng đăng nhập, tầng hook: LoginScreen -> useLogin (file này) -> signIn -> auth-service.
    * Không làm ở đây: gọi HTTP (service) và hiển thị lỗi (screen).
    */
   ```

2. **Đầu hàm** (hàm, hook, component, service): JSDoc 1–2 dòng tóm tắt hàm làm gì,
   kèm side effect quan trọng nếu có (lưu token, xoá cache, điều hướng). Không liệt
   kê lại từng bước ở đây. ESLint (`jsdoc/require-jsdoc`) báo lỗi khi hàm export
   trong các thư mục đó thiếu JSDoc.

3. **Thân hàm**: phần giải thích chính. Comment ngắn trước mỗi bước hoặc nhóm bước
   xử lý để thân hàm đọc như một dàn ý: chuẩn bị dữ liệu, gọi API, xử lý lỗi, cập
   nhật cache… Gộp các dòng cùng một ý vào một comment, không cần mỗi dòng code
   một comment. Ghi rõ _vì sao_ khi có lý do không hiển nhiên: workaround, thứ tự
   bắt buộc, yêu cầu pháp lý, số magic, ADR liên quan.

   ```ts
   /** Hook đăng nhập email + mật khẩu; thành công thì lưu phiên và rời màn auth. */
   export function useLogin(): IUseLoginResult {
     // Mutation gọi signIn; lỗi API được đổi thành câu báo lỗi cho người dùng
     const mutation = useMutation({ … });

     // Bọc mutateAsync và reset để màn hình nhận hàm ổn định qua các lần render
     const login = useCallback(…);
     const clearError = useCallback(…);
   ```

Quy tắc:

- Hàm chỉ có một bước, hoặc JSX đọc là hiểu, thì không cần comment trong thân.
- Interface/type export chỉ comment field có tên chưa tự rõ nghĩa.
- Không lặp lại nguyên văn code, không để code bị comment out.
- `TODO(owner): nội dung (issue)` và `FIXME(owner): nội dung`; không TODO vô danh.
- Không sửa comment trong code sinh tự động (`src/ui/atoms/icon/glyphs/`).
- Sửa comment trong cùng thay đổi làm đổi hành vi mà nó mô tả.

## Đặt tên interface và type

Tên `interface` bắt đầu bằng `I`, tên `type` alias bắt đầu bằng `T`, phần còn lại
viết PascalCase, để đọc là biết ngay một cái tên là interface hay type alias.
ESLint (`@typescript-eslint/naming-convention`) báo lỗi khi đặt sai.

```ts
// src/features/auth/types/auth.types.ts
export interface ILoginCredentials {
  readonly email: string;
  readonly password: string;
}
export type TAuthStatus =
  | { status: 'initializing' }
  | { status: 'guest' }
  | { status: 'authenticated'; user: IUserProfile };
```

- Chỉ đổi tên, không vì quy ước này mà chuyển `type` sang `interface` hay ngược lại.
- Tham số generic (`T`, `TData`, `TResponse`) không thuộc quy ước này.
- Ngoại lệ: tên do thư viện quy định khi mở rộng type của nó (ví dụ
  `ReactNavigation.RootParamList` trong `src/app/navigation/types.ts`), tắt rule
  tại dòng đó kèm comment lý do.

## Đặt tên hàm gọi API

Hàm `async` export trong `src/features/<feature>/services/*-service.ts` (hàm gọi API,
hoặc giữ chỗ cho API backend chưa có như `deleteAccountApi`) có tên kết thúc bằng `Api`,
để ở hook hay screen nhìn là biết lời gọi đó đi qua mạng.
ESLint báo lỗi với mọi hàm `async` export trong file service thiếu hậu tố này.

```ts
// src/features/athletes/services/athlete-service.ts
export async function listAthletesApi(
  signal?: AbortSignal,
): Promise<readonly IAthleteSummary[]> { … }
export function parseAthleteSummary(value: unknown): IAthleteSummary { … }
```

- Hàm thuần không gọi mạng (`parse*`, `disciplineLabel`) giữ tên thường.
- Rule nhận diện hàm gọi API qua từ khoá `async`: hàm gọi API luôn khai báo `async`,
  không trả thẳng `apiRequest(...)` từ một hàm thường.
- Key của object `authService` dùng cùng tên (`authService.loginApi`).

## Dependency changes

- npm is the only package manager.
- Commit `package-lock.json` whenever dependencies change.
- Do not edit the lockfile by hand.
- Add or upgrade a dependency in a dedicated pull request when practical.
- Explain why the dependency is needed and verify its React Native 0.87 and New
  Architecture compatibility.
- A dependency change is incomplete until Android and iOS native builds pass.

## Native changes

- Changes under `android/` or `ios/` require a native-aware reviewer.
- Do not upgrade Gradle, AGP, Kotlin, Xcode settings, CocoaPods, or deployment targets
  as part of a feature pull request.
- Never commit release keys, certificates, provisioning profiles, passwords, tokens,
  or private environment files.
- Generated build folders and CocoaPods must remain untracked.

## Architecture rules

- The intended dependency direction is `app -> features -> shared` and
  `app -> shared`.
- Screens do not call HTTP APIs directly.
- Feature-specific code remains inside the owning feature.
- Shared code must not import application or feature modules.
- Do not create empty folders or abstractions without a current responsibility.

These boundaries are enforced by `npm run architecture:check`. Reviewers must still
check semantic violations that static analysis cannot identify.

## Required checks

Before opening or updating a pull request, run:

```sh
npm run verify
```

Changes affecting Android must also pass a debug Android build. Changes affecting
iOS or native dependencies must pass a clean iOS simulator build on macOS.

Every pull request must pass these GitHub Actions checks before merge:

- `Quality`
- `Android debug build`
- `iOS simulator build`
- `Commit messages`

If a check is skipped because its prerequisite failed, fix the first failure and
rerun the workflow. Do not merge by bypassing a required check.

## Definition of done

A change is done only when:

- acceptance criteria are met;
- types, formatting, lint, and tests pass;
- relevant error, loading, empty, and accessibility states are covered;
- no secret or sensitive value is logged or committed;
- native builds pass when affected; and
- documentation and ADRs are updated when behavior or architecture changes.
