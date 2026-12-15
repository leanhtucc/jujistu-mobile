import type { ImageSourcePropType } from 'react-native';
import type { TIconName } from '@jujistu/ui';

export type TAthleteBelt = 'white' | 'blue' | 'purple' | 'brown' | 'black';

/** 'Tất cả' hoặc nhãn nội dung thi suy ra từ mã nội dung thi của ban tổ chức. */
export type TAthleteDisciplineFilter = string;

export interface IAthleteSummary {
  readonly id: string;
  readonly name: string;
  readonly team: string;
  readonly division: string;
  readonly disciplines: readonly TAthleteDisciplineFilter[];
  readonly goldMedals: number;
  readonly belt?: TAthleteBelt;
  /** Chỉ VĐV có hồ sơ mới mở được màn hành trình. */
  readonly hasProfile: boolean;
  readonly avatarUrl?: string;
}

export type TMedalLabel = 'HCV' | 'HCB' | 'HCĐ';

export type TCareerMedalVariant = 'accent' | 'neutral' | 'outline' | 'solid';

export type TMatchResult = 'win' | 'loss' | 'pending';

export interface ICareerMatch {
  readonly round: string;
  readonly result: TMatchResult;
  readonly opponent: string;
  readonly team: string;
  readonly method: string;
  readonly hasVideo: boolean;
}

export interface ICareerEvent {
  readonly kind: 'event';
  readonly id: string;
  readonly dateLabel: string;
  readonly name: string;
  readonly division: string;
  /** Nhãn huy chương, hoặc trạng thái như `CK 20:00` khi chung kết chưa diễn ra. */
  readonly outcome: string;
  readonly outcomeVariant: TCareerMedalVariant;
  readonly isMedal: boolean;
  readonly record: string;
  readonly hasVideo: boolean;
  readonly isLive: boolean;
  readonly matches: readonly ICareerMatch[];
}

export interface ICareerMilestone {
  readonly kind: 'milestone';
  readonly id: string;
  readonly dateLabel: string;
  readonly icon: TIconName;
  readonly title: string;
  readonly description: string;
}

export type TCareerItem = ICareerEvent | ICareerMilestone;

export interface ICareerYear {
  readonly year: string;
  readonly items: readonly TCareerItem[];
}

export interface IAthleteStat {
  readonly value: string;
  readonly label: string;
}

export interface IAthleteMedalCount {
  readonly label: TMedalLabel;
  readonly variant: TCareerMedalVariant;
  readonly count: number;
}

export interface IAthleteRival {
  readonly name: string;
  readonly team: string;
  readonly record: string;
  readonly meetings: number;
  /** True khi VĐV đang bị dẫn trong thành tích đối đầu. */
  readonly trailing: boolean;
}

export interface IAthleteProfile {
  readonly athleteId: string;
  readonly overline: string;
  readonly subtitle: string;
  /** Dữ liệu đai chưa được ghi nhận; thiếu thì hero ẩn hàng đai. */
  readonly belt?: TAthleteBelt;
  readonly beltDegrees?: number;
  readonly beltLabel?: string;
  readonly yearsRange: string;
  /** Không có khi VĐV chưa có avatar; hero sẽ không hiện ảnh. */
  readonly photo?: ImageSourcePropType;
  readonly stats: readonly IAthleteStat[];
  readonly medals: readonly IAthleteMedalCount[];
  readonly career: readonly ICareerYear[];
  readonly rivals: readonly IAthleteRival[];
}

export type TCareerFilter = 'Tất cả' | 'Huy chương' | 'Có video' | 'Cột mốc';
