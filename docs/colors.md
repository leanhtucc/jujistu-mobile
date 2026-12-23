# Hệ thống màu JUJISTU

Theme của app theo bộ nhận diện Đại hội Thể thao toàn quốc lần thứ X - 2026, cùng bảng màu với web
`BaseWeb-Jujitsu` (`tokens-dai-hoi.css`). Quyết định và lý do: [ADR 0025](adr/0025-dai-hoi-theme.md).

Nơi định nghĩa:

- Màu gốc: `src/shared/theme/tokens/colors.ts`
- Màu theo vai trò: `src/shared/theme/semantic/colors.ts`
- Dải chuyển màu: `src/shared/theme/semantic/gradients.ts`

---

## 1. Màu gốc (`primitiveColors`)

- **navy**: 500 `#31457E`, 550 `#263D7F`, 600 `#1F3573`, 700 `#172A63`, 750 `#142557`, 800 `#111E47`, 900 `#0B1A45`
- **royal**: 500 `#0B40DC`, 700 `#0830A8`, 900 `#06217A`
- **ice**: 0 `#F5F8FF`, 100 `#D3DCF5`, 200 `#C0CAE6`, 300 `#BFE3FF`
- **cyan**: 300 `#5FE0FF`, 500 `#2FD0FF`, 600 `#2FA8FF`, 900 `#224E89`
- **rose**: 300 `#FFA3A8`, 900 `#433367`
- **brand**: red `#FF2B2B`, redSolid `#C72222`, orange `#FF7A00`, yellow `#FFD200`, green `#22C03C`, cyan `#2FD0FF`, blue `#2F5BD8`
- **neutral**: 0 `#FFFFFF`, 550 `#434343`
- **gi**: 100 `#EFEAE1`, 300 `#CFC7BA`
- **belt**: white `#EFEAE1`, blue `#2F5DA8`, purple `#6C3FA3`, brown `#6E4529`, black `#0A0A0A`, barColor `#D42A1E`, barDefault `#0A0A0A`
- **alpha**: line `rgba(160, 190, 255, 0.27)`, lineSoft `rgba(160, 190, 255, 0.17)`, lineStrong `rgba(160, 190, 255, 0.40)`, cyan35 `rgba(47, 208, 255, 0.35)`, cyan55 `rgba(47, 208, 255, 0.55)`, navy45 `rgba(3, 14, 60, 0.45)`, navy80 `rgba(6, 13, 38, 0.80)`, black40 `rgba(0, 0, 0, 0.40)`

`belt` là màu đai thật, không đổi theo theme.

## 2. Màu theo vai trò (`semanticColors`)

### 2.1. `background`

| Token             | Màu gốc        | Giá trị                 | Dùng cho                                            |
| ----------------- | -------------- | ----------------------- | --------------------------------------------------- |
| `canvas`          | `navy[700]`    | `#172A63`               | Nền mặc định của mọi màn hình                       |
| `canvasDeep`      | `navy[800]`    | `#111E47`               | Thanh tab dưới, vùng sâu hơn nền chính              |
| `hero`            | `royal[500]`   | `#0B40DC`               | Mép trên băng đầu trang và dải sau thanh trạng thái |
| `surface`         | `navy[600]`    | `#1F3573`               | Thẻ, danh sách, hộp thoại                           |
| `surfaceSubtle`   | `navy[550]`    | `#263D7F`               | Bề mặt phụ, trạng thái đang nhấn                    |
| `surfaceElevated` | `navy[500]`    | `#31457E`               | Bề mặt nổi, nút phụ, khối ngày của giải đã xong     |
| `field`           | `navy[750]`    | `#142557`               | Nền ô nhập                                          |
| `eventSurface`    | `royal[700]`   | `#0830A8`               | Nền thẻ sự kiện, chỗ chờ ảnh                        |
| `glass`           | `alpha.navy45` | `rgba(3, 14, 60, 0.45)` | Nút, ô số nằm trên băng xanh hoặc trên ảnh          |
| `overlay`         | `alpha.navy80` | `rgba(6, 13, 38, 0.80)` | Lớp phủ khi mở sheet, hộp thoại                     |
| `accentTint`      | `cyan[900]`    | `#224E89`               | Nền nhấn nhạt của phần đang chọn                    |
| `dangerTint`      | `rose[900]`    | `#433367`               | Nền cảnh báo                                        |
| `gi`              | `gi[100]`      | `#EFEAE1`               | Nền sáng của vé và thẻ nổi bật Shop                 |
| `giDeep`          | `gi[300]`      | `#CFC7BA`               | Viền, phần đậm trên nền sáng                        |

### 2.2. `text`

| Token          | Màu gốc        | Giá trị   | Dùng cho                                                      |
| -------------- | -------------- | --------- | ------------------------------------------------------------- |
| `primary`      | `ice[0]`       | `#F5F8FF` | Tiêu đề, nội dung chính                                       |
| `secondary`    | `ice[100]`     | `#D3DCF5` | Mô tả                                                         |
| `tertiary`     | `ice[200]`     | `#C0CAE6` | Ghi chú, ngày tháng, placeholder                              |
| `accent`       | `cyan[500]`    | `#2FD0FF` | Link, chữ của phần đang chọn                                  |
| `highlight`    | `brand.yellow` | `#FFD200` | Dòng chữ nhỏ trên tiêu đề, tháng, số HCV; không dùng cho link |
| `error`        | `rose[300]`    | `#FFA3A8` | Chữ báo lỗi                                                   |
| `live`         | `rose[300]`    | `#FFA3A8` | Nhãn đang diễn ra                                             |
| `inverse`      | `navy[900]`    | `#0B1A45` | Chữ trên nền sáng                                             |
| `inverseMuted` | `neutral[550]` | `#434343` | Chữ phụ trên nền sáng                                         |
| `onAction`     | `navy[900]`    | `#0B1A45` | Chữ, icon trên nút chính                                      |
| `onAccent`     | `navy[900]`    | `#0B1A45` | Chữ trên nền xanh băng đặc                                    |

`icon` dùng cùng giá trị với `text` theo tên tương ứng.

### 2.3. `border`

| Token     | Màu gốc            | Giá trị                     |
| --------- | ------------------ | --------------------------- |
| `default` | `alpha.line`       | `rgba(160, 190, 255, 0.27)` |
| `subtle`  | `alpha.lineSoft`   | `rgba(160, 190, 255, 0.17)` |
| `strong`  | `alpha.lineStrong` | `rgba(160, 190, 255, 0.40)` |
| `accent`  | `cyan[500]`        | `#2FD0FF`                   |
| `error`   | `rose[300]`        | `#FFA3A8`                   |
| `inverse` | `alpha.black40`    | `rgba(0, 0, 0, 0.40)`       |

### 2.4. `action` và `status`

| Token       | Màu gốc          | Giá trị   | Dùng cho                                         |
| ----------- | ---------------- | --------- | ------------------------------------------------ |
| `primary`   | `brand.redSolid` | `#C72222` | Đỏ đặc mang chữ trắng: số đếm, nhãn đang diễn ra |
| `secondary` | `navy[500]`      | `#31457E` | Nền nút phụ                                      |

| Token   | Màu gốc          | Giá trị   | Dùng cho                                        |
| ------- | ---------------- | --------- | ----------------------------------------------- |
| `error` | `brand.redSolid` | `#C72222` | Nền báo lỗi đặc                                 |
| `live`  | `brand.red`      | `#FF2B2B` | Chấm nhỏ báo đang diễn ra; quá sáng để mang chữ |

Chữ báo lỗi dùng `text.error` (hồng nhạt), không dùng `status.error`: đỏ đặc trên nền navy chỉ đạt khoảng 2:1.

Các trạng thái `success`, `warning`, `info` chưa có token riêng; component dùng kiểu trung tính.

### 2.5. `brand`

Sáu màu logo Đại hội, chỉ dùng cho dải 6 màu (`AppRibbonBar`) và dải lụa (`AppHeroGlow`).

## 3. Dải chuyển màu (`semanticGradients`)

- `action.button`: nền nút chính, đang mượn tạm "trắng võ phục" `#F5F8FF` -> `#BFE3FF`.
- `action.primary`: checkbox, radio, toggle, thanh tiến độ, nhãn tab đang chọn, `#5FE0FF` -> `#2FA8FF`.
- `title`: chữ lớn ở màn chờ và đăng nhập, `#F5F8FF` -> `#C0CAE6` -> `#F5F8FF`.
- `hero`: băng đầu trang, `#0B40DC` -> `#0830A8` -> `#06217A`.

**Đổi màu nút chính**: sửa `action.button` trong `gradients.ts` và `text.onAction` trong `colors.ts`. Không phải sửa màn nào.

---

## 4. Hướng Dẫn Sử Dụng Trong Mã Nguồn

### Cách 1: Sử dụng Hook `useAppTheme` trong Functional Component

```tsx
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { dsTypography, useAppTheme } from '@jujistu/shared/theme';

export const MyComponent: React.FC = () => {
  const { colors, gradients } = useAppTheme();

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background.surface }]}
    >
      <Text style={[styles.title, { color: colors.text.primary }]}>
        Tiêu đề màn hình
      </Text>
      <Text style={[styles.subtitle, { color: colors.text.secondary }]}>
        Mô tả nội dung ngắn
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderRadius: 8,
  },
  title: dsTypography.title,
  subtitle: dsTypography.body,
});
```

### Cách 2: Sử dụng trực tiếp `semanticColors` trong `StyleSheet.create` tĩnh

```tsx
import { StyleSheet } from 'react-native';
import { semanticColors } from '@jujistu/shared/theme';

export const styles = StyleSheet.create({
  card: {
    backgroundColor: semanticColors.background.surface,
    borderColor: semanticColors.border.default,
    borderWidth: 1,
    padding: 16,
  },
  errorText: {
    color: semanticColors.text.error,
  },
});
```

---

## 5. Quy tắc

1. Không viết mã màu trực tiếp trong màn hình hay component, trừ màu bóng đổ, màu đai và ảnh minh họa.
2. Màn hình và component feature chỉ dùng `semanticColors`, không dùng `primitiveColors` (ngoại lệ: khung QR trắng của vé).
3. Xanh băng cho phần bấm được và đang chọn, vàng cho nhãn, đỏ cho lỗi và đang diễn ra.
