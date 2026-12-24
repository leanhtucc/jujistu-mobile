import type { IResponsiveMetrics } from '@jujistu/shared/constants/responsive';
import { useScreenActive } from '@jujistu/shared/hooks/use-screen-active';
import { fontFamilies, semanticColors } from '@jujistu/shared/theme';
import { AppPressable, AppScrim } from '@jujistu/ui';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import type { IHomeHeroSlide } from '../data/home-content';

const FIGMA_ACTIVE_WIDTH = 281;
const FIGMA_ACTIVE_HEIGHT = 158.0625;
const FIGMA_INACTIVE_WIDTH = 222;
const FIGMA_INACTIVE_HEIGHT = 125;
const SLIDE_DURATION = 4500;

/** Tính kích thước slide hero (active và inactive) từ độ rộng cửa sổ để layout thích ứng phone và tablet (ADR-0010). Tách riêng để unit test không cần render. */
export function resolveHomeHeroGeometry(
  responsive: Pick<IResponsiveMetrics, 'shortestSide' | 'width'> &
    Partial<
      Pick<IResponsiveMetrics, 'isTablet' | 'isLargeTablet' | 'sizeClass'>
    >,
) {
  // Nhận diện tablet từ nhiều tín hiệu (cờ responsive, sizeClass, cạnh ngắn >= 600)
  const isTablet =
    Boolean(responsive.isTablet) ||
    Boolean(responsive.isLargeTablet) ||
    responsive.sizeClass === 'tablet' ||
    responsive.sizeClass === 'largeTablet' ||
    responsive.shortestSide >= 600;

  // Tablet: slide 16:9, active tối đa 640, inactive bằng 79% active
  if (isTablet) {
    const activeWidth = Math.min(640, responsive.width * 0.72);
    const activeHeight = activeWidth * (9 / 16);
    const inactiveWidth = activeWidth * 0.79;
    const inactiveHeight = inactiveWidth * (9 / 16);

    return {
      activeHeight: Math.round(activeHeight),
      activeWidth: Math.round(activeWidth),
      inactiveHeight: Math.round(inactiveHeight),
      inactiveWidth: Math.round(inactiveWidth),
    } as const;
  }

  // Phone: giữ tỉ lệ theo thiết kế Figma
  const activeWidth = Math.min(
    responsive.width - 32,
    Math.max(250, responsive.width * 0.78),
  );
  const activeHeight = activeWidth * (FIGMA_ACTIVE_HEIGHT / FIGMA_ACTIVE_WIDTH);
  const inactiveWidth =
    activeWidth * (FIGMA_INACTIVE_WIDTH / FIGMA_ACTIVE_WIDTH);
  const inactiveHeight =
    inactiveWidth * (FIGMA_INACTIVE_HEIGHT / FIGMA_INACTIVE_WIDTH);

  return {
    activeHeight,
    activeWidth,
    inactiveHeight,
    inactiveWidth,
  } as const;
}

export interface IHomeHeroCarouselProps {
  readonly slides: readonly IHomeHeroSlide[];
  readonly onInitialImageSettled?: () => void;
  readonly onPressSlide?: (slide: IHomeHeroSlide) => void;
}

/**
 * Carousel hero đầu trang Home, tự chuyển slide mỗi 4.5 giây và vuốt tay được; dừng khi Home bị che.
 * `onInitialImageSettled` báo cho màn hình biết ảnh đầu đã tải xong (hoặc lỗi), splash khởi động chờ tín hiệu này (ADR-0009).
 */
export function HomeHeroCarousel({
  slides,
  onInitialImageSettled,
  onPressSlide,
}: IHomeHeroCarouselProps) {
  // State vị trí slide, độ rộng đo thực tế của container và animation thanh tiến độ
  const [activeIndex, setActiveIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(
    Dimensions.get('window').width - 32,
  );
  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView> | null>(
    null,
  );
  const progressAnim = useRef(new Animated.Value(0)).current;
  const active = useScreenActive();

  // Khi người dùng vuốt xong: suy ra slide mới từ offset; đổi index thì effect bên dưới chạy lại tiến độ
  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const offsetX = event.nativeEvent.contentOffset.x;
      const index = Math.round(offsetX / containerWidth);
      if (index >= 0 && index < slides.length && index !== activeIndex) {
        setActiveIndex(index);
      }
    },
    [activeIndex, containerWidth, slides.length],
  );

  // Mỗi slide: chạy tiến độ từ 0, hết giờ thì sang slide kế tiếp. Tiến độ phải dùng native driver:
  // chạy bằng JS thì mỗi khung hình là một lần layout lại cả màn, chiếm trọn thread JS
  useEffect(() => {
    // Một banner thì đứng yên: không có slide kế tiếp để chuyển
    if (!active || slides.length < 2) {
      return undefined;
    }
    progressAnim.setValue(0);
    const animation = Animated.timing(progressAnim, {
      duration: SLIDE_DURATION,
      easing: Easing.linear,
      toValue: 1,
      useNativeDriver: true,
    });
    animation.start();

    const timer = setTimeout(() => {
      const next = (activeIndex + 1) % slides.length;
      scrollViewRef.current?.scrollTo({
        animated: true,
        x: next * containerWidth,
      });
      setActiveIndex(next);
    }, SLIDE_DURATION);

    return () => {
      clearTimeout(timer);
      animation.stop();
    };
  }, [active, activeIndex, containerWidth, progressAnim, slides.length]);

  // Chỉ báo `onInitialImageSettled` một lần, khi ảnh đầu tải xong hoặc lỗi
  const initialSettledRef = useRef(false);
  const handleImageSettled = useCallback(() => {
    if (!initialSettledRef.current) {
      initialSettledRef.current = true;
      onInitialImageSettled?.();
    }
  }, [onInitialImageSettled]);

  return (
    <View
      accessibilityLabel="Banner sự kiện nổi bật"
      accessibilityValue={{
        max: slides.length,
        min: 1,
        now: activeIndex + 1,
      }}
      onLayout={e => {
        const w = e.nativeEvent.layout.width;
        if (w > 0) setContainerWidth(w);
      }}
      style={styles.root}
    >
      <ScrollView
        contentContainerStyle={{
          width: containerWidth * slides.length,
        }}
        horizontal
        nestedScrollEnabled
        onMomentumScrollEnd={handleScroll}
        pagingEnabled
        ref={scrollViewRef}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        style={[styles.scroll, { width: containerWidth }]}
      >
        {slides.map((slide, index) => {
          // Splash chỉ chờ ảnh đang thấy (ảnh đầu); ảnh sau tải xong trước cũng không được báo
          const onSettled = index === 0 ? handleImageSettled : undefined;
          return (
            <AppPressable
              key={slide.id}
              onPress={() => onPressSlide?.(slide)}
              style={({ pressed }) => [
                styles.card,
                { width: containerWidth },
                pressed && styles.cardPressed,
              ]}
            >
              <Image
                fadeDuration={0}
                onError={onSettled}
                onLoad={onSettled}
                resizeMode="cover"
                source={slide.image}
                style={[StyleSheet.absoluteFill, styles.cardImage]}
              />
              {/* Lớp phủ tối nhẹ ở trên và dưới để chữ dễ đọc */}
              <AppScrim edge="top" height={64} strength={0.5} />
              <AppScrim edge="bottom" height="72%" />

              {/* Tag và tiêu đề của slide ở phần dưới */}
              <View style={styles.textContainer}>
                {slide.tag ? (
                  <View style={styles.tagPill}>
                    <Text style={styles.tagText}>{slide.tag}</Text>
                  </View>
                ) : null}

                <Text numberOfLines={2} style={styles.titleText}>
                  {slide.title}
                </Text>
              </View>
            </AppPressable>
          );
        })}
      </ScrollView>

      {/* Thanh tiến độ từng slide ở phía trên: slide đã qua đầy, slide đang hiện chạy theo animation; một slide thì ẩn */}
      {slides.length > 1 ? (
        <View style={styles.indicatorsContainer}>
          {slides.map((slide, index) => {
            const isActive = index === activeIndex;
            const isPast = index < activeIndex;
            return (
              <View key={`indicator-${slide.id}`} style={styles.indicatorTrack}>
                {isActive ? (
                  <Animated.View
                    style={[
                      styles.indicatorBar,
                      styles.indicatorBarActive,
                      { transform: [{ scaleX: progressAnim }] },
                    ]}
                  />
                ) : (
                  <View
                    style={[
                      styles.indicatorBar,
                      isPast
                        ? styles.indicatorBarFilled
                        : styles.indicatorBarEmpty,
                    ]}
                  />
                )}
              </View>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: semanticColors.border.default,
    backgroundColor: semanticColors.background.canvas,
    height: 220,
  },
  scroll: {
    height: 220,
  },
  card: {
    height: 220,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: semanticColors.background.surface,
  },
  cardPressed: {
    opacity: 0.95,
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    gap: 8,
  },
  tagPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: semanticColors.action.primary,
  },
  tagText: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.mono.medium,
    fontSize: 10,
    letterSpacing: 0.8,
  },
  titleText: {
    color: semanticColors.text.primary,
    fontFamily: fontFamilies.heading.bold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.3,
  },
  indicatorsContainer: {
    position: 'absolute',
    top: 12,
    left: 14,
    right: 14,
    flexDirection: 'row',
    gap: 4,
  },
  indicatorTrack: {
    flex: 1,
    height: 3,
    borderRadius: 2,
    backgroundColor: semanticColors.border.strong,
    overflow: 'hidden',
  },
  indicatorBar: {
    height: 3,
    borderRadius: 2,
    backgroundColor: semanticColors.text.primary,
  },
  // Giãn từ mép trái bằng transform vì native driver không animate được width
  indicatorBarActive: {
    transformOrigin: 'left',
    width: '100%',
  },
  indicatorBarFilled: {
    width: '100%',
  },
  indicatorBarEmpty: {
    width: '0%',
  },
});
