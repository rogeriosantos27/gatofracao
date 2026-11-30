/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export {
  DialogueBoxOverlay as DialogOverlay,
  DialogueBoxOverlay,
  parseDialogueMarkup,
  sliceDialogueTokens,
  getDialogueVisibleLength,
  getBaseCharDelayMs,
  getPunctuationPauseMs,
  extractReadableLineText,
} from './DialogueBoxOverlay';
export type {
  DialogueBoxOverlayProps,
  DialogOverlayProps,
  DialogueToken,
  DialogueHistoryEntry,
} from './DialogueBoxOverlay';
