import { QueryClientProvider } from '@tanstack/react-query';
import React, { type PropsWithChildren } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { createQueryClient } from '@jujistu/shared/services/api/query-client';

import { ApiAccessTokenBridge } from './ApiAccessTokenBridge';

// Một QueryClient duy nhất cho cả vòng đời app
const queryClient = createQueryClient();

/** Bọc app bằng SafeAreaProvider, QueryClientProvider và cầu nối token API (thứ tự từ ngoài vào trong). */
export function AppProviders({ children }: PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ApiAccessTokenBridge>{children}</ApiAccessTokenBridge>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
