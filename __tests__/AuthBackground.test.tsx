import { AuthBackground } from '@jujistu/features/auth';
import { semanticColors } from '@jujistu/shared/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

describe('AuthBackground', () => {
  it('keeps children visible over the canvas colour', () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <AuthBackground>
          <Text>Authentication content</Text>
        </AuthBackground>,
      );
    });

    const root = tree.root.findAllByType(View)[0];
    const content = tree.root.findByType(Text);

    expect(StyleSheet.flatten(root.props.style)).toMatchObject({
      backgroundColor: semanticColors.background.canvas,
    });
    expect(content.props.children).toBe('Authentication content');
  });

  it('reports ready after its first layout', () => {
    const onReady = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;

    act(() => {
      tree = ReactTestRenderer.create(
        <AuthBackground onReady={onReady}>
          <Text>Authentication content</Text>
        </AuthBackground>,
      );
    });

    const root = tree.root.findAllByType(View)[0];

    expect(onReady).not.toHaveBeenCalled();
    act(() => root.props.onLayout());
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});
