import type { NavigatorScreenParams } from '@react-navigation/native';

import { AUTH_ROUTES, MAIN_ROUTES, ROOT_ROUTES } from './routes';

export type TAuthStackParamList = {
  [AUTH_ROUTES.WELCOME]: undefined;
  [AUTH_ROUTES.LOGIN]: undefined;
  [AUTH_ROUTES.REGISTER]: undefined;
};

export type TMainStackParamList = {
  [MAIN_ROUTES.HOME]: undefined;
  [MAIN_ROUTES.PROFILE]: undefined;
  [MAIN_ROUTES.SHOP]: undefined;
  [MAIN_ROUTES.SHOP_CHECKOUT]:
    | {
        /** Thanh toán đơn chưa trả này thay vì đặt đơn từ giỏ hàng. */
        orderCode?: string;
      }
    | undefined;
  [MAIN_ROUTES.SHOP_ORDERS]: undefined;
  [MAIN_ROUTES.SHOP_ORDER_DETAIL]: { code: string };
  [MAIN_ROUTES.TOURNAMENTS]: undefined;
  [MAIN_ROUTES.TOURNAMENT_DETAIL]: {
    tournamentId: string;
    initialTab?: 'Lịch thi đấu' | 'Kết quả' | 'Tổng sắp' | 'Nhánh đấu';
  };
  [MAIN_ROUTES.MATCH_SCORE]: {
    /** Giải chứa trận, để tra tên hai VĐV trong lịch đã tải. */
    tournamentId: string;
    matchId: number;
  };
  [MAIN_ROUTES.ATHLETES]: undefined;
  [MAIN_ROUTES.ATHLETE_JOURNEY]: {
    athleteId?: string;
  };
  [MAIN_ROUTES.MISSIONS]: undefined;
  [MAIN_ROUTES.REWARDS]: undefined;
  [MAIN_ROUTES.REDEMPTIONS]: undefined;
  [MAIN_ROUTES.TICKETS]: {
    /** Buổi chọn sẵn khi mở từ thẻ vé ở Trang chủ. */
    sessionId?: number;
  };
  [MAIN_ROUTES.MY_TICKETS]: undefined;
  [MAIN_ROUTES.VIDEOS]: undefined;
  [MAIN_ROUTES.VIDEO_PLAYER]: {
    videoId: string;
  };
};

export type TRootStackParamList = {
  [ROOT_ROUTES.AUTH]: NavigatorScreenParams<TAuthStackParamList> | undefined;
  [ROOT_ROUTES.MAIN]: NavigatorScreenParams<TMainStackParamList> | undefined;
};

declare global {
  namespace ReactNavigation {
    // Tên do React Navigation quy định để mở rộng type toàn cục, không đổi theo quy ước I/T
    // eslint-disable-next-line @typescript-eslint/naming-convention
    interface RootParamList extends TRootStackParamList {}
  }
}
