# Kiến trúc jujistu-mobile

Bản tóm tắt tiếng Việt để đọc nhanh. Quy tắc chính thức và chi tiết: [architecture.md](architecture.md),
cấu hình môi trường: [environment-configuration.md](environment-configuration.md).

## 1. Tổng quan

```text
jujistu-mobile/
├── index.js, App.tsx      # Điểm vào native, trỏ sang src/app
├── src/                   # Toàn bộ code của app, chia làm 4 tầng
│   ├── app/               # Tầng 1: ghép các phần của app lại (providers, navigation, khởi động)
│   ├── features/          # Tầng 2: 9 tính năng (auth, home, shop, tournaments, athletes, missions, tickets, videos, notifications)
│   ├── ui/                # Tầng 3: design system (atoms → molecules → organisms)
│   └── shared/            # Tầng 4: hạ tầng (config, API client, theme, logger, errors)
├── assets/                # Ảnh, font, SVG icon (không đặt trong src)
├── __tests__/             # Toàn bộ test Jest gom chung một chỗ
├── scripts/               # Công cụ build: Babel plugin cho env, check kiến trúc, sinh icon
├── docs/                  # Tài liệu kiến trúc, ADR, hướng dẫn env
├── android/, ios/         # Project native
└── config gốc             # .env.*, babel, metro, tailwind, tsconfig, jest, eslint, husky, CI
```

Chiều import chỉ đi một chiều, từ tầng trên xuống tầng dưới:

```text
┌─────┐     ┌──────────┐     ┌────┐     ┌────────┐
│     │     │          │     │    │     │        │
│ app ├────►│ features ├────►│ ui ├────►│ shared │
│     │     │          │     │    │     │        │
└──┬──┘     └─────┬────┘     └────┘     └────────┘
   │              │             ▲            ▲
   └──────────────┴─────────────┴────────────┘
```

Một request dữ liệu đi qua các bước sau:

```text
┌──────────────────┐     ┌──────────────┐
│                  │     │              │
│      Screen      │     │  .env.<env>  │
│                  │     │              │
└─────────┬────────┘     └───────┬──────┘
          │                      │
          │                babel inline
          │                      │
          ▼                      ▼
┌──────────────────┐     ┌──────────────┐
│                  │     │              │
│   feature hook   │     │  appConfig   │
│                  │     │              │
└─────────┬────────┘     └───────┬──────┘
          │                      │
          ▼                      │
┌──────────────────┐             │
│                  │             │
│ feature service  │             │
│                  │             │
└─────────┬────────┘             │
          │                      │
          ├──────────────────────┘
          │
          ▼
┌──────────────────┐
│                  │
│    apiRequest    │
│                  │
└─────────┬────────┘
          │
          ▼
┌──────────────────┐
│                  │
│ api.anhpddev.com │
│                  │
└──────────────────┘
```

## 2. Chi tiết từng tầng

### src/app/: ghép app lại với nhau

```text
└── app/
    ├── App.tsx                     # Gọi bootstrapApp(), bọc AppProviders, render RootNavigator
    ├── bootstrap/bootstrapApp.ts   # Chạy một lần lúc khởi động: nạp config đã kiểm env, ghi log
    ├── providers/
    │   ├── AppProviders.tsx          # Các lớp bọc: SafeArea → QueryClientProvider → ApiAccessTokenBridge
    │   └── ApiAccessTokenBridge.tsx  # Đưa token vào http-client; khi nhận 401 thì refresh token rồi gửi lại request
    └── navigation/
        ├── RootNavigator.tsx         # Đọc phiên đăng nhập, dựng Main (+ Auth khi là khách), phủ màn loading
        ├── use-startup-readiness.ts  # 5 tín hiệu sẵn sàng + 4 giây tối thiểu rồi mới tắt màn loading (ADR-0009)
        ├── AuthNavigator.tsx         # Welcome → Login → Register
        ├── MainNavigator.tsx         # Home, Shop, Tournaments, Athletes, Missions, Tickets, Videos…
        ├── NavigationFallback.tsx    # Màn splash hoặc chờ trong lúc navigation chưa sẵn sàng
        ├── routes.ts, types.ts       # Tên route và type ParamList
        └── bottom-navigation-items.ts, tab-icon-assets.ts  # Danh sách tab dưới và icon của từng tab
```

### src/features/: các tính năng

Mỗi feature dùng cùng một bộ thư mục, thư mục nào chưa cần thì không tạo:

| Thư mục       | Vai trò                                                                   |
| ------------- | ------------------------------------------------------------------------- |
| `index.ts`    | Những gì feature cho bên ngoài dùng; app chỉ import qua file này          |
| `screens/`    | Màn hình mà navigator mở                                                  |
| `components/` | Khối UI chỉ feature này dùng                                              |
| `hooks/`      | Gọi TanStack Query và trả dữ liệu sẵn cho UI                              |
| `services/`   | Gọi `apiRequest`, chuyển DTO snake_case thành model                       |
| `data/`       | `*-content.ts` là nội dung tĩnh, `*-selectors.ts` là hàm lọc và tính toán |
| `types/`      | Model mà màn hình dùng                                                    |

| Feature          | Làm gì                                                                                         | Nguồn dữ liệu |
| ---------------- | ---------------------------------------------------------------------------------------------- | ------------- |
| `auth/`          | Đăng nhập, đăng ký bằng email và mật khẩu; `sign-in.ts` lần lượt login → lưu token → gọi `/me` | API           |
| `shop/`          | Cửa hàng, giỏ hàng, checkout, đơn hàng, đếm ngược thanh toán                                   | API           |
| `athletes/`      | Danh sách vận động viên, hành trình thi đấu                                                    | API           |
| `tournaments/`   | Danh sách giải; lịch, kết quả, bảng huy chương                                                 | API           |
| `missions/`      | Nhiệm vụ, chuỗi ngày liên tiếp (streak), ví xu và đá quý                                       | API           |
| `home/`          | Trang chủ v4: carousel, quick actions, tin tức, sản phẩm, video, vé                            | Dữ liệu tĩnh  |
| `videos/`        | Thư viện video, tìm kiếm, trình phát, fullscreen                                               | Dữ liệu tĩnh  |
| `tickets/`       | Chọn phiên, khu, ghế; xem vé của tôi (`ticket-store.ts` giữ vé trong bộ nhớ)                   | Dữ liệu tĩnh  |
| `notifications/` | NotificationCenter                                                                             | Dữ liệu tĩnh  |

### src/ui/: design system (import qua `@jujistu/ui`)

```text
└── ui/
    ├── index.ts        # Điểm vào công khai duy nhất của design system
    ├── atoms/          # Thành phần nhỏ nhất: button, input, otp, checkbox, radio, toggle, tag, avatar, progress, belt-bar…
    │   ├── *-theme.ts, *.types.ts  # Biến thể style và type props, tách khỏi component
    │   └── icon/         # <AppIcon name=…> cùng các glyph được sinh từ SVG
    ├── molecules/      # Ghép từ atoms: bottom-sheet, confirm-sheet, card, chip, tab, toast, tooltip, quantity-stepper…
    ├── organisms/      # Khối lớn: app-header, app-bottom-navigation, sign-in-gate
    ├── templates/      # Đang trống
    └── utils/          # primary-gradient-fill (nền gradient màu chính)
```

### src/shared/: hạ tầng, không chứa UI

```text
└── shared/
    ├── config/appConfig.ts      # Lấy giá trị từ .env để dựng apiBaseUrl và debug log; bắt buộc HTTPS
    ├── services/api/
    │   ├── http-client.ts         # apiRequest: timeout, gắn token, xử lý 401, rơi về mock khi không có baseUrl
    │   ├── token-manager.ts       # Đọc, ghi token trong Keychain
    │   ├── refresh-token.ts       # Khóa để nhiều lỗi 401 cùng lúc chỉ refresh token một lần
    │   ├── query-client.ts        # Tạo QueryClient (retry, stale time)
    │   ├── paths.ts               # Toàn bộ đường dẫn endpoint
    │   ├── schema.ts, types.ts, api-error.ts, api-config.ts  # Envelope, chuẩn hóa lỗi, timeout 30 giây
    │   ├── request-activity.ts    # Đếm số request đang chạy để hiện lớp phủ loading
    │   └── mock-api.ts            # Dữ liệu giả cho auth và app-version khi không có baseUrl
    ├── theme/
    │   ├── tokens/                # Token gốc: màu, spacing, radius, typography, elevation, motion…
    │   ├── semantic/              # Token theo ý nghĩa (action.primary, text.secondary…)
    │   └── theme.ts, useAppTheme.ts  # Gộp token thành theme và hook để dùng
    ├── logger/                  # Logger có tag, tự ẩn thông tin cá nhân và token
    ├── errors/AppError.ts       # Các class lỗi có cấu trúc
    ├── constants/responsive.ts  # Phân loại màn hình điện thoại, tablet
    └── hooks/                   # use-track-mission (báo tiến độ nhiệm vụ), use-transient-message (toast tự tắt)
```
