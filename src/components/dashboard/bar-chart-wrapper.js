/**
 * This file intentionally uses a plain .js extension and does NOT use TypeScript
 * or the NativeWind JSX pragma. This is critical: babel-preset-expo only applies
 * `jsxImportSource: 'nativewind'` to files processed with the nativewind preset.
 * By using a plain JS file we bypass NativeWind's JSX transform entirely.
 *
 * This prevents react-native-css-interop from wrapping the BarChart's internal
 * TouchableOpacity / Pressable components — which was causing the
 * "Couldn't find a navigation context" error when state updates triggered
 * re-renders inside the chart.
 */

// @ts-nocheck
/* eslint-disable */
'use strict';

const React = require('react');
const { BarChart } = require('react-native-gifted-charts');

function BarChartWrapper(props) {
  return React.createElement(BarChart, props);
}

module.exports = { BarChartWrapper };
