const REDACTION_PLACEHOLDER = '***';

/**
 * Các pattern nhận diện giá trị nhạy cảm trong log.
 * Mỗi mục thay phần credential hoặc PII nhận ra được bằng placeholder cố định để message
 * (có cấu trúc hay tự do) không lộ bí mật ra console, crash reporter hay hệ thống gom log.
 */
const SENSITIVE_PATTERNS: ReadonlyArray<{
  label: string;
  pattern: RegExp;
  replacement: string;
}> = [
  // Giá trị header Authorization: "Bearer <token>", "Basic <token>"
  {
    label: 'authorization',
    pattern: /\b(Bearer|Basic)\s+\S+/gi,
    replacement: `$1 ${REDACTION_PLACEHOLDER}`,
  },
  // Cặp key=value mà tên key gợi ý là bí mật (password, token, api key...)
  {
    label: 'key-value secret',
    pattern:
      /(password|secret|token|api[_-]?key|access[_-]?key|refresh[_-]?token)[=:]\s*\S+/gi,
    replacement: `$1=${REDACTION_PLACEHOLDER}`,
  },
  // Địa chỉ email: che một phần, giữ ký tự đầu + ***@domain
  {
    label: 'email',
    pattern:
      /\b([a-zA-Z0-9._%+-])([a-zA-Z0-9._%+-]*)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})\b/g,
    replacement: `$1${REDACTION_PLACEHOLDER}@$3`,
  },
];

/**
 * Thay các pattern nhạy cảm trong `message` bằng placeholder đã che.
 * Hàm thuần, không side effect, gọi được ở mọi ngữ cảnh.
 */
export function redactSensitiveValues(message: string): string {
  let result = message;

  // Áp lần lượt từng pattern (Authorization, key=value bí mật, email)
  for (const { pattern, replacement } of SENSITIVE_PATTERNS) {
    result = result.replace(pattern, replacement);
  }

  return result;
}
