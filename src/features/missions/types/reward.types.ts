/** Một món quà đổi bằng Xu. */
export interface IReward {
  readonly id: number;
  readonly name: string;
  readonly imageUrl: string;
  /** Số Xu để đổi. */
  readonly price: number;
  /** Số lượng còn lại. */
  readonly stock: number;
  /** Hạn chót để đổi (chuỗi ISO). */
  readonly expiresAt: string;
}

/** Một lượt đổi quà của người dùng. */
export interface IRedemption {
  /** Mã đưa cho ban tổ chức để nhận quà. */
  readonly code: string;
  readonly rewardId: number;
  readonly rewardName: string;
  readonly imageUrl: string;
  /** Số Xu đã trừ. */
  readonly price: number;
  readonly createdAt: string;
  /** Lúc ban tổ chức trao quà; null khi chưa nhận. */
  readonly deliveredAt: string | null;
}

export interface IRedeemResult {
  readonly redemption: IRedemption;
  readonly balance: number;
}

/** Quà đổi được hay không, và vì sao không. */
export type TRewardStatus =
  | 'available'
  | 'redeemed'
  | 'expired'
  | 'soldOut'
  | 'notEnoughCoins';

export interface IRewardRowModel extends IReward {
  readonly status: TRewardStatus;
  /** Số Xu còn thiếu; 0 khi đủ. */
  readonly missingCoins: number;
  /** Ví dụ `Hết hạn sau 5 ngày`. */
  readonly expiryLabel: string;
}
