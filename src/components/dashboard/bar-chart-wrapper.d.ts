import type { ComponentProps } from 'react';
import type { BarChart } from 'react-native-gifted-charts';

declare module './bar-chart-wrapper' {
  export const BarChartWrapper: React.FC<ComponentProps<typeof BarChart>>;
}

export {};
