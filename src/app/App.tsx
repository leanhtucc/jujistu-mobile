import { StatusBar } from 'react-native';

import { bootstrapApp } from './bootstrap/bootstrapApp';
import { RootNavigator } from './navigation/RootNavigator';
import { AppProviders } from './providers/AppProviders';

// Chạy bootstrap một lần ở cấp module, trước khi component nào được render
bootstrapApp();

/** Nội dung app: status bar sáng và RootNavigator, nằm trong AppProviders. */
function AppContent() {
  return (
    <>
      <StatusBar barStyle="light-content" hidden={false} />
      <RootNavigator />
    </>
  );
}

/**
 * Component gốc của app: bọc AppContent bằng AppProviders (safe area, query cache, cầu nối token API).
 */
export default function App() {
  return (
    <AppProviders>
      <AppContent />
    </AppProviders>
  );
}
