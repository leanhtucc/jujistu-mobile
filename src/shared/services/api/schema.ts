/**
 * Envelope chung cho giao tiếp với backend.
 * DTO wire riêng của từng feature phải nằm trong thư mục feature đó
 * (vd `src/features/<feature>/services/*-api.types.ts`).
 */

export type TApiEnvelope<TData = unknown> = {
  data?: TData;
  message: string;
  status: number;
  success: boolean;
};
