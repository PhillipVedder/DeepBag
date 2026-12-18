import React from 'react';
import { Text } from 'react-native';
import { styles as ui } from './ui';

// TODO(ai): Add a move visualization viewer and an opt-in film tagging flow.
// Keep these noninteractive until the corresponding models are available.
export function AiPlaceholder() {
  return <Text style={ui.sub}>In development: Move Studio and game film tagging</Text>;
}
