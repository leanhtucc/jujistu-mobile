import { AppButton, AppConfirmSheet } from '@jujistu/ui';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import ReactTestRenderer, { act } from 'react-test-renderer';

const SAFE_AREA_METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

describe('AppConfirmSheet', () => {
  it('shows the copy and routes the two buttons to confirm and cancel', () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    let tree!: ReactTestRenderer.ReactTestRenderer;
    act(() => {
      tree = ReactTestRenderer.create(
        <SafeAreaProvider initialMetrics={SAFE_AREA_METRICS}>
          <AppConfirmSheet
            confirmLabel="Đăng xuất"
            message="Bạn có chắc?"
            onCancel={onCancel}
            onConfirm={onConfirm}
            title="Đăng xuất"
            visible
          />
        </SafeAreaProvider>,
      );
    });

    expect(JSON.stringify(tree.toJSON())).toContain('Bạn có chắc?');
    const [cancel, confirm] = tree.root.findAllByType(AppButton);
    expect(cancel.props.label).toBe('Hủy');
    act(() => cancel.props.onPress());
    act(() => confirm.props.onPress());
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
