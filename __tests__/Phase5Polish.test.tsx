import { QueryClientProvider } from '@tanstack/react-query';
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { HomeScreen } from '@jujistu/features/home';
import { AppButton, AppStampIn } from '@jujistu/ui';

import { createHomeQueryClient } from './__mocks__/data/home';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

const mounted: ReactTestRenderer.ReactTestRenderer[] = [];

function render(element: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <QueryClientProvider client={createHomeQueryClient()}>
        <SafeAreaProvider initialMetrics={metrics}>{element}</SafeAreaProvider>
      </QueryClientProvider>,
    );
  });
  mounted.push(tree);
  return tree;
}

function has(tree: ReactTestRenderer.ReactTestRenderer, testID: string) {
  return tree.root.findAllByProps({ testID }).length > 0;
}

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  act(() => {
    mounted.splice(0).forEach(tree => tree.unmount());
  });
  jest.useRealTimers();
});

describe('Home unread badge', () => {
  it('hides the bell dot when nothing is unread', () => {
    const user = { displayName: 'Minh', avatarUrl: null };
    const unread = render(<HomeScreen user={user} />);
    expect(has(unread, 'home-unread-badge')).toBe(true);

    const read = render(
      <HomeScreen hasUnreadNotifications={false} user={user} />,
    );
    expect(has(read, 'home-unread-badge')).toBe(false);
  });

  it('shows the balance owned by the app', () => {
    const tree = render(
      <HomeScreen coinBalance={12550} user={{ displayName: 'Minh' }} />,
    );
    // The thousands separator depends on the runtime's locale data.
    expect(
      tree.root.findAll(node =>
        /^Số dư 12[.,]?550 xu$/.test(String(node.props.accessibilityLabel)),
      ).length,
    ).toBeGreaterThan(0);
  });
});

describe('AppButton belt tip', () => {
  it('adds the tip to an enabled primary button only', () => {
    const tip = (props: Partial<React.ComponentProps<typeof AppButton>>) =>
      render(
        <AppButton label="Tiếp tục" onPress={jest.fn()} {...props} />,
      ).root.findAllByProps({ testID: 'app-belt-tip' }).length;

    expect(tip({})).toBe(0);
    expect(tip({ beltTip: true })).toBeGreaterThan(0);
    expect(tip({ beltTip: true, disabled: true })).toBe(0);
    expect(tip({ beltTip: true, appearance: 'soft' })).toBe(0);
    expect(tip({ beltTip: true, variant: 'secondaryDark' })).toBe(0);
  });
});

describe('AppStampIn', () => {
  it('renders its children while animating in', () => {
    const tree = render(
      <AppStampIn>
        <Text>ĐÃ ĐẶT</Text>
      </AppStampIn>,
    );
    expect(has(tree, 'app-stamp-in')).toBe(true);
    expect(tree.root.findAllByProps({ children: 'ĐÃ ĐẶT' }).length).toBe(2);
  });
});
