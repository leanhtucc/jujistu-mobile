import { primitiveColors } from '../tokens/colors';

export const semanticColors = {
  background: {
    canvas: primitiveColors.navy[700],
    canvasDeep: primitiveColors.navy[800],
    /** Mép trên của băng đầu trang và dải sau thanh trạng thái. */
    hero: primitiveColors.royal[500],
    surface: primitiveColors.navy[600],
    surfaceSubtle: primitiveColors.navy[550],
    surfaceElevated: primitiveColors.navy[500],
    /** Nền ô nhập. */
    field: primitiveColors.navy[750],
    eventSurface: primitiveColors.royal[700],
    /** Nền kính mờ của nút, ô số nằm trên băng đầu trang hoặc trên ảnh. */
    glass: primitiveColors.alpha.navy45,
    overlay: primitiveColors.alpha.navy80,
    accentTint: primitiveColors.cyan[900],
    dangerTint: primitiveColors.rose[900],
    gi: primitiveColors.gi[100],
    giDeep: primitiveColors.gi[300],
  },

  text: {
    primary: primitiveColors.ice[0],
    secondary: primitiveColors.ice[100],
    tertiary: primitiveColors.ice[200],
    accent: primitiveColors.cyan[500],
    /** Dòng chữ nhỏ trên tiêu đề, tháng, số huy chương vàng; không dùng cho link. */
    highlight: primitiveColors.brand.yellow,
    error: primitiveColors.rose[300],
    /** Nhãn đang diễn ra, đi cùng chấm `status.live`. */
    live: primitiveColors.rose[300],
    inverse: primitiveColors.navy[900],
    /** Chữ phụ trên nền sáng (`background.gi`). */
    inverseMuted: primitiveColors.neutral[550],
    /** Chữ và icon trên nút chính. */
    onAction: primitiveColors.navy[900],
    /** Chữ trên nền xanh băng đặc. */
    onAccent: primitiveColors.navy[900],
  },

  icon: {
    primary: primitiveColors.ice[0],
    secondary: primitiveColors.ice[100],
    tertiary: primitiveColors.ice[200],
    error: primitiveColors.rose[300],
    inverse: primitiveColors.navy[900],
    /** Dấu trong checkbox, radio, toggle khi đang bật (nền xanh băng). */
    onAccent: primitiveColors.navy[900],
  },

  border: {
    default: primitiveColors.alpha.line,
    subtle: primitiveColors.alpha.lineSoft,
    strong: primitiveColors.alpha.lineStrong,
    accent: primitiveColors.cyan[500],
    error: primitiveColors.rose[300],
    /** Đường kẻ trên nền sáng (`background.gi`). */
    inverse: primitiveColors.alpha.black40,
  },

  stitch: {
    color: primitiveColors.alpha.lineSoft,
    accent: primitiveColors.alpha.cyan55,
  },

  belt: primitiveColors.belt,

  /** Sáu màu logo Đại hội cho dải màu; thứ tự vẽ là đỏ -> xanh dương. */
  brand: primitiveColors.brand,

  /** `primary` là đỏ đặc mang chữ trắng: đang diễn ra, số đếm, dấu trên vé. Nút chính dùng `gradients.action.button`. */
  action: {
    primary: primitiveColors.brand.redSolid,
    secondary: primitiveColors.navy[500],
  },

  /** Màu nền đặc; chữ báo lỗi dùng `text.error`. */
  status: {
    error: primitiveColors.brand.redSolid,
    /** Chấm nhỏ báo đang diễn ra, sắp hết; quá nhạt để mang chữ. */
    live: primitiveColors.brand.red,
  },

  /** Vùng chọn trong ô nhập, trong suốt để chữ vẫn đọc được. */
  selection: primitiveColors.alpha.cyan35,
} as const;

export type TSemanticColors = typeof semanticColors;
