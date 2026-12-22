import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { AppIcon } from '@jujistu/ui';

import { HomeEventTicketSection } from '../src/features/home/components/HomeEventTicketSection';
import { HomeFeaturedVideoSection } from '../src/features/home/components/HomeFeaturedVideoSection';
import { HomeNewsSection } from '../src/features/home/components/HomeNewsSection';
import { HomeQuickActions } from '../src/features/home/components/HomeQuickActions';
import {
  HOME_NEWS_POPULATED,
  HOME_TICKET_SESSION,
  HOME_VIDEOS_POPULATED,
} from './__mocks__/data/home';

describe('Home feed sections', () => {
  it('renders only the quick actions that lead somewhere and forwards presses', () => {
    const onPressAction = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <HomeQuickActions onPressAction={onPressAction} />,
      );
    });

    const labels = tree.root
      .findAllByType(Text)
      .map(node => node.props.children);
    expect(labels).toEqual(['Lịch giải', 'Kết quả', 'Vé', 'Video']);
    expect(
      tree.root.findAllByType(AppIcon).map(node => node.props.name),
    ).toEqual(['calendarCheck', 'medal', 'ticket', 'youtubeLogo']);

    const eventAction = tree.root.findByProps({
      accessibilityLabel: 'Vé',
    });
    act(() => eventAction.props.onPress());
    expect(onPressAction).toHaveBeenCalledWith(
      expect.objectContaining({ key: 'tickets' }),
    );

    act(() => tree.unmount());
  });

  it('shows the sessions on sale and forwards the chosen one', () => {
    const onPressChooseSeat = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <HomeEventTicketSection
          onPressChooseSeat={onPressChooseSeat}
          sessions={[HOME_TICKET_SESSION]}
        />,
      );
    });

    const card = tree.root.findByProps({
      accessibilityLabel: 'Chọn chỗ cho Chung kết Newaza NoGi',
    });
    act(() => card.props.onPress());
    expect(onPressChooseSeat).toHaveBeenCalledWith(HOME_TICKET_SESSION);

    act(() => tree.unmount());
  });

  it('renders the two featured videos and the Figma news row', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <>
          <HomeFeaturedVideoSection items={HOME_VIDEOS_POPULATED} />
          <HomeNewsSection news={HOME_NEWS_POPULATED} />
        </>,
      );
    });

    const text = tree.root.findAllByType(Text).map(node => node.props.children);
    expect(text).toEqual(
      expect.arrayContaining([
        'Phát lại & highlight',
        'Trận chung kết thử nghiệm',
        'Tin tức',
        '01/01/2026',
      ]),
    );

    act(() => tree.unmount());
  });
});
