/**
 * Cho component biết màn chứa nó có đang hiện hay không.
 * Luồng: app shell đặt ScreenActiveProvider quanh từng tab -> component có timer hoặc animation
 * gọi useScreenActive để dừng khi bị che. Dùng context nên đổi tab chỉ render lại đúng các component này.
 */
import { createContext, useContext } from 'react';

// Mặc định true: màn đứng riêng trong stack không cần provider
const ScreenActiveContext = createContext(true);

export const ScreenActiveProvider = ScreenActiveContext.Provider;

/** True khi màn đang hiện; false khi tab bị ẩn hoặc có màn khác đẩy lên trên. */
export function useScreenActive(): boolean {
  return useContext(ScreenActiveContext);
}
