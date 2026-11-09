// Logo (PRD 9.1): "SoleCare" in Inter bold, teal, with a small water drop above the "o".
// Illustration: simple teal line drawing of a sneaker with a water drop.
import { Text, View } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';

import { colors } from '@/lib/theme';

function Drop({ size = 10 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 1.3} viewBox="0 0 10 13">
      <Path d="M5 0 C5 0 0 6 0 8.5 A5 4.5 0 0 0 10 8.5 C10 6 5 0 5 0 Z" fill={colors.teal} />
    </Svg>
  );
}

export function Wordmark({ size = 32 }: { size?: number }) {
  const text = { fontSize: size, lineHeight: size * 1.2 };
  return (
    <View accessibilityRole="header" accessibilityLabel="SoleCare" className="flex-row items-end">
      <Text style={text} className="font-bold text-teal">S</Text>
      <View className="items-center">
        <Drop size={size * 0.28} />
        <Text style={text} className="font-bold text-teal">o</Text>
      </View>
      <Text style={text} className="font-bold text-teal">leCare</Text>
    </View>
  );
}

export function SneakerIllustration({ size = 160 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 0.7} viewBox="0 0 160 112" accessibilityLabel="Line drawing of a sneaker with a water drop">
      <Path
        d="M18 78 C18 70 22 64 30 62 L62 54 C70 52 76 46 80 38 L86 28 C88 24 94 24 96 28 L104 44 C110 54 122 58 134 60 C144 62 150 68 150 76 L150 82 L18 82 Z"
        fill="none"
        stroke={colors.teal}
        strokeWidth={3}
        strokeLinejoin="round"
      />
      <Path d="M14 82 L154 82 C156 82 156 92 154 92 L14 92 C12 92 12 82 14 82 Z" fill="none" stroke={colors.teal} strokeWidth={3} />
      <Path d="M84 40 L96 46 M80 48 L92 54 M76 56 L88 62" stroke={colors.teal} strokeWidth={2.5} strokeLinecap="round" />
      <Path d="M44 30 C44 30 36 40 36 45 A8 7 0 0 0 52 45 C52 40 44 30 44 30 Z" fill={colors.tealLight} stroke={colors.teal} strokeWidth={2.5} />
      <Circle cx={124} cy={36} r={3} fill={colors.teal} />
      <Circle cx={22} cy={50} r={2} fill={colors.teal} />
      <Path d="M24 100 L144 100" stroke={colors.tealLight} strokeWidth={6} strokeLinecap="round" />
    </Svg>
  );
}
