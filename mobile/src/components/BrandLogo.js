import React from 'react';
import { StyleSheet, View } from 'react-native';

import { BRAND } from '@/constants/colors';

/**
 * Geometric MindTrack AI emblem built with crisp native Views.
 * Represents a balanced mind, crescent reflection, and marigold spark.
 */
export default function BrandLogo({ size = 84, variant = 'dark' }) {
  const outerBg = variant === 'light' ? BRAND.deepAubergine : 'rgba(255, 255, 255, 0.12)';
  const ringBorder = variant === 'light' ? 'rgba(58, 15, 52, 0.14)' : 'rgba(234, 170, 0, 0.45)';
  const pageBg = BRAND.white;
  const spineColor = BRAND.deepAubergine;
  const sparkColor = BRAND.marigold;

  const scale = size / 84;

  return (
    <View
      style={[
        styles.outer,
        {
          width: size,
          height: size,
          borderRadius: size * 0.30,
          backgroundColor: outerBg,
          borderColor: ringBorder,
        },
      ]}>
      {/* Stylized open journal / mind diamond */}
      <View
        style={{
          width: 44 * scale,
          height: 36 * scale,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <View
          style={{
            width: 20 * scale,
            height: 28 * scale,
            backgroundColor: pageBg,
            borderTopLeftRadius: 10 * scale,
            borderBottomLeftRadius: 4 * scale,
            borderTopRightRadius: 3 * scale,
            borderBottomRightRadius: 2 * scale,
            marginRight: 1.5 * scale,
            transform: [{ skewY: '6deg' }],
            justifyContent: 'center',
            paddingLeft: 4 * scale,
          }}>
          <View
            style={{
              width: 9 * scale,
              height: 2.2 * scale,
              borderRadius: 2,
              backgroundColor: 'rgba(58, 15, 52, 0.25)',
              marginBottom: 4 * scale,
            }}
          />
          <View
            style={{
              width: 11 * scale,
              height: 2.2 * scale,
              borderRadius: 2,
              backgroundColor: 'rgba(58, 15, 52, 0.25)',
            }}
          />
        </View>
        <View
          style={{
            width: 20 * scale,
            height: 28 * scale,
            backgroundColor: pageBg,
            borderTopRightRadius: 10 * scale,
            borderBottomRightRadius: 4 * scale,
            borderTopLeftRadius: 3 * scale,
            borderBottomLeftRadius: 2 * scale,
            marginLeft: 1.5 * scale,
            transform: [{ skewY: '-6deg' }],
            justifyContent: 'center',
            alignItems: 'flex-end',
            paddingRight: 4 * scale,
          }}>
          <View
            style={{
              width: 9 * scale,
              height: 2.2 * scale,
              borderRadius: 2,
              backgroundColor: 'rgba(58, 15, 52, 0.25)',
              marginBottom: 4 * scale,
            }}
          />
          <View
            style={{
              width: 11 * scale,
              height: 2.2 * scale,
              borderRadius: 2,
              backgroundColor: sparkColor,
            }}
          />
        </View>
        <View
          style={{
            position: 'absolute',
            width: 2 * scale,
            height: 26 * scale,
            backgroundColor: spineColor,
            opacity: 0.2,
          }}
        />
      </View>

      {/* Marigold AI spark orb */}
      <View
        style={{
          position: 'absolute',
          top: 13 * scale,
          width: 11 * scale,
          height: 11 * scale,
          borderRadius: 99,
          backgroundColor: sparkColor,
          borderWidth: 2 * scale,
          borderColor: variant === 'light' ? BRAND.deepAubergine : '#4A1843',
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
  },
});
