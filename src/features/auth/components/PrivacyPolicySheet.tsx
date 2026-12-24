/**
 * Sheet chính sách bảo vệ dữ liệu, mở từ dòng đồng ý khi đăng ký và chân trang đăng nhập.
 * Nội dung bám Luật 91/2025/QH15 và NĐ 356/2025/NĐ-CP (mục đích, quyền, thời hạn xóa).
 * Chỉ hiển thị; trạng thái đồng ý do màn hình giữ.
 */
import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppBottomSheet, AppButton } from '@jujistu/ui';
import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

type TPolicySection = { readonly title: string; readonly body: string };

const POLICY_SECTIONS: readonly TPolicySection[] = [
  {
    title: 'Mục đích thu thập',
    body: 'Chúng tôi thu thập họ tên, email và số điện thoại (nếu bạn cung cấp) để quản lý tài khoản và tham gia giải đấu. Khi bạn làm nhiệm vụ, chúng tôi ghi nhận ngày đăng nhập, video đã xem và hồ sơ vận động viên đã mở chỉ để cộng xu thưởng; dữ liệu này không dùng cho quảng cáo.',
  },
  {
    title: 'Đổi xu lấy quà',
    body: 'Xu dùng để đổi quà trong ứng dụng, không đổi được thành tiền. Khi bạn đổi quà, chúng tôi lưu món quà, số xu, mã đổi quà và thời điểm nhận để ban tổ chức đối chiếu và trao quà; ban tổ chức xem được họ tên và email của bạn. Nếu bạn nhắn ban tổ chức qua Facebook hoặc TikTok, các nền tảng này xử lý tin nhắn theo chính sách riêng của họ.',
  },
  {
    title: 'Ảnh đại diện',
    body: 'Ảnh đại diện là tùy chọn. Ứng dụng chỉ nhận ảnh bạn tự chọn, không đọc các ảnh khác trong máy. Ảnh được lưu trên Cloudinary, dịch vụ lưu trữ ảnh có máy chủ ở nước ngoài, kèm mã tài khoản của bạn; chúng tôi không gửi họ tên, email hay số điện thoại của bạn cho Cloudinary. Ai có đường dẫn ảnh đều xem được ảnh. Khi bạn bấm Xóa ảnh, ảnh được gỡ khỏi hồ sơ; để xóa hẳn file ảnh, hãy gửi yêu cầu tới support@jujistu.vn.',
  },
  {
    title: 'Video từ YouTube',
    body: 'Video trong ứng dụng phát bằng trình phát của YouTube (Google). Khi bạn mở một video, YouTube nhận địa chỉ IP và thông tin thiết bị của bạn theo chính sách riêng của Google; chúng tôi không gửi họ tên, email hay số điện thoại của bạn cho YouTube.',
  },
  {
    title: 'Thông báo đẩy',
    body: 'Thông báo đẩy mặc định tắt và chỉ hoạt động khi bạn bấm theo dõi một giải đấu. Khi đó, Firebase Cloud Messaging (Google) nhận mã định danh cài đặt của ứng dụng và danh sách giải đấu bạn theo dõi; chúng tôi không gửi họ tên, email hay số điện thoại của bạn cho Google. Bạn có thể bỏ theo dõi bất kỳ lúc nào ở trang giải đấu hoặc trong mục Thông báo.',
  },
  {
    title: 'Mua vé và thanh toán',
    body: 'Khi bạn mua vé, chúng tôi lưu buổi thi đấu, chỗ ngồi, số tiền và trạng thái thanh toán để phát hành vé, soát vé và hoàn tiền. Bạn thanh toán trên trang của SePay: SePay nhận mã đơn, số tiền và mã tài khoản của bạn trong ứng dụng, không nhận họ tên, email hay số điện thoại từ chúng tôi. SePay báo lại kết quả giao dịch và chúng tôi lưu kết quả này để đối soát.',
  },
  {
    title: 'Quyền của bạn',
    body: 'Bạn có quyền yêu cầu xem, chỉnh sửa hoặc xóa tài khoản và dữ liệu bất kỳ lúc nào.',
  },
  {
    title: 'Thời hạn xử lý xóa dữ liệu',
    body: 'Yêu cầu xóa được phản hồi trong 2 ngày làm việc và hoàn tất xóa vĩnh viễn trong tối đa 20 ngày theo quy định pháp luật Việt Nam.',
  },
  {
    title: 'Đơn vị vận hành',
    body: 'JUJISTU Vietnam. Email hỗ trợ: support@jujistu.vn.',
  },
];

type TPrivacyPolicySheetProps = {
  visible: boolean;
  onClose: () => void;
};

/** Bottom sheet chính sách bảo vệ dữ liệu; đóng bằng nút, backdrop hoặc nút back phần cứng. */
export function PrivacyPolicySheet({
  visible,
  onClose,
}: TPrivacyPolicySheetProps) {
  return (
    <AppBottomSheet
      closeAccessibilityLabel="Đóng chính sách"
      onClose={onClose}
      title="Chính sách bảo vệ dữ liệu cá nhân"
      visible={visible}
    >
      <Text style={styles.legalBasis}>
        Theo Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15 và Nghị định
        356/2025/NĐ-CP
      </Text>
      <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
        {POLICY_SECTIONS.map((section, index) => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.index}>{index + 1}</Text>
            <View style={styles.sectionText}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Text style={styles.sectionBody}>{section.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <AppButton
        containerStyle={styles.button}
        label="Đã hiểu"
        onPress={onClose}
        size="md"
      />
    </AppBottomSheet>
  );
}

const styles = StyleSheet.create({
  button: {
    marginTop: 8,
    width: '100%',
  },
  index: {
    color: semanticColors.text.accent,
    fontFamily: fontFamilies.primary.bold,
    fontSize: 16,
    lineHeight: 22,
    width: 18,
  },
  legalBasis: {
    color: semanticColors.text.tertiary,
    fontFamily: fontFamilies.primary.regular,
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 16,
  },
  scroll: {
    maxHeight: 420,
  },
  section: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  sectionBody: {
    color: semanticColors.text.secondary,
    fontFamily: fontFamilies.primary.regular,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 2,
  },
  sectionText: {
    flex: 1,
  },
  sectionTitle: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.primary.bold,
    fontSize: 15,
    lineHeight: 22,
  },
});
