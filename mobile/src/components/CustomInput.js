import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Radius, Spacing } from '@/constants/spacing';
import { useApp } from '@/services/AppContext';

export default function CustomInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  leftIcon,
  rightIcon,
  onRightPress,
  secureTextEntry = false,
  multiline = false,
  numberOfLines = 1,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoCorrect = true,
  maxLength,
  style,
  inputStyle,
  helperText,
}) {
  const { theme } = useApp();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? theme.error
    : focused
      ? theme.primary
      : theme.border;

  return (
    <View style={[styles.wrapper, style]}>
      {label ? (
        <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      ) : null}

      <View
        style={[
          styles.container,
          multiline && styles.multilineContainer,
          {
            backgroundColor: theme.surface,
            borderColor,
          },
        ]}>
        {leftIcon ? (
          <View style={styles.leftIcon}>
            <AppIcon
              name={leftIcon}
              size={20}
              color={error ? theme.error : focused ? theme.primary : theme.textSecondary}
            />
          </View>
        ) : null}

        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.textSecondary}
          secureTextEntry={secureTextEntry}
          multiline={multiline}
          numberOfLines={numberOfLines}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          maxLength={maxLength}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          textAlignVertical={multiline ? 'top' : 'center'}
          style={[
            styles.input,
            multiline && styles.multilineInput,
            { color: theme.textBody },
            inputStyle,
          ]}
        />

        {rightIcon ? (
          <Pressable
            onPress={onRightPress}
            hitSlop={10}
            style={styles.rightIcon}
            accessibilityRole="button">
            <AppIcon name={rightIcon} size={20} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text style={[styles.errorText, { color: theme.error }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[styles.helperText, { color: theme.textSecondary }]}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 2,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: Radius.md,
    borderWidth: 1.5,
    paddingHorizontal: Spacing.md + 2,
    minHeight: 52,
  },
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: Spacing.md,
    minHeight: 150,
  },
  leftIcon: {
    marginRight: Spacing.sm + 2,
  },
  rightIcon: {
    marginLeft: Spacing.sm,
    padding: 2,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
  multilineInput: {
    paddingVertical: 0,
    minHeight: 126,
    lineHeight: 23,
  },
  errorText: {
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  helperText: {
    fontSize: 12,
    marginLeft: 4,
  },
});
