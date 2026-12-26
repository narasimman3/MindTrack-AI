import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Text } from 'react-native';

export default function AppIcon({ name, size = 22, color = '#3A0F34', style }) {
  const resolvedName =
    typeof name === 'string'
      ? { android: name, web: name, ios: name }
      : name;

  return (
    <SymbolView
      name={resolvedName}
      size={size}
      tintColor={color}
      style={style}
      fallback={<Text style={{ color, fontSize: size * 0.7 }}>•</Text>}
    />
  );
}
