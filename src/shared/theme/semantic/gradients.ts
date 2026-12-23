import { primitiveColors } from '../tokens/colors';

export const semanticGradients = {
  action: {
    /**
     * Nền nút chính, đang mượn tạm màu trắng võ phục (ADR 0025). Đổi màu nút thì sửa ở đây
     * và `semanticColors.text.onAction` (màu chữ, icon trên nút).
     */
    button: {
      start: primitiveColors.ice[0],
      end: primitiveColors.ice[300],
    },
    /** Checkbox, radio, toggle, thanh tiến độ và nhãn tab đang chọn. */
    primary: {
      start: primitiveColors.cyan[300],
      end: primitiveColors.cyan[600],
    },
  },
  /** Chữ tiêu đề lớn ở màn chờ và đăng nhập: ánh kim sáng, đọc được trên nền xanh. */
  title: {
    start: primitiveColors.ice[0],
    middle: primitiveColors.ice[200],
    end: primitiveColors.ice[0],
  },
  /** Nền băng đầu trang; `start` trùng `background.hero` để liền với dải thanh trạng thái. */
  hero: {
    start: primitiveColors.royal[500],
    middle: primitiveColors.royal[700],
    end: primitiveColors.royal[900],
  },
} as const;

export type TSemanticGradients = typeof semanticGradients;
