import { AppButton } from '@jujistu/ui';
import React from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

import { SignInGate } from '@jujistu/ui';

const SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderGate(signedIn: boolean, onLogin = jest.fn()) {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  act(() => {
    tree = ReactTestRenderer.create(
      <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
        <SignInGate kind="shop" onLogin={onLogin} signedIn={signedIn}>
          <Text>secret data</Text>
        </SignInGate>
      </SafeAreaProvider>,
    );
  });
  return tree;
}

describe('SignInGate', () => {
  it('hides the screen and routes the button to sign-in when signed out', () => {
    const onLogin = jest.fn();
    const tree = renderGate(false, onLogin);

    expect(JSON.stringify(tree.toJSON())).not.toContain('secret data');
    act(() => tree.root.findByType(AppButton).props.onPress());
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  it('renders the screen when signed in', () => {
    const tree = renderGate(true);

    expect(JSON.stringify(tree.toJSON())).toContain('secret data');
  });
});
