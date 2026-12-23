import { AppMedal } from '@jujistu/ui';
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { AthleteListRow } from '../src/features/athletes/components/AthleteListRow';
import { TournamentMedalTableTab } from '../src/features/tournaments/components/TournamentMedalTableTab';

function render(element: React.ReactElement) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(element);
  });
  return tree;
}

const athlete = (goldMedals: number) => ({
  id: '7',
  name: 'Trần Đức Anh',
  team: 'CLB Sen Trắng',
  division: 'Nam 69 kg',
  goldMedals,
  disciplines: [],
  hasProfile: true,
});

describe('AthleteListRow gold count', () => {
  it.each([
    [0, 0, false],
    [2, 1, true],
  ])(
    'with %s gold medals renders %s medal image',
    (goldMedals, images, announced) => {
      const onPress = jest.fn();
      const tree = render(
        <AthleteListRow athlete={athlete(goldMedals)} onPress={onPress} />,
      );
      const row = tree.root.findAll(
        node =>
          node.props.testID === 'athlete-row-7' &&
          typeof node.props.onPress === 'function',
      )[0];

      expect(tree.root.findAllByType(AppMedal)).toHaveLength(images);
      expect(row.props.accessibilityLabel.includes('huy chương vàng')).toBe(
        announced,
      );
      act(() => row.props.onPress());
      expect(onPress).toHaveBeenCalledTimes(1);
    },
  );
});

describe('TournamentMedalTableTab ranks', () => {
  it('shows a medal for ranks 1-3 and the number from rank 4', () => {
    const rows = [1, 2, 3, 4].map(rank => ({
      rank,
      team: `Đoàn ${rank}`,
      gold: 70,
      silver: 80,
      bronze: 90,
      total: 240,
    }));
    const tree = render(<TournamentMedalTableTab rows={rows} />);
    const texts = tree.root.findAllByType(Text).map(t => t.props.children);

    expect(
      tree.root.findAllByType(AppMedal).map(node => node.props.metal),
    ).toEqual(['gold', 'silver', 'bronze']);
    expect(texts).toContain(4);
    expect(texts).not.toContain(3);
  });
});
