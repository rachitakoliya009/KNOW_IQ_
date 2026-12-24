import { useCallback, useEffect, useRef, useState } from 'react';
import { copyTextSafely } from '../utils/clipboard';
import { SharePayload, triggerThreeTierShare } from '../utils/shareLoop';

export type UnifiedShareFeedback = 'shared' | 'copied' | null;

/**
 * Unified 3-tier share & copy hook shared across screens and modals
 * (FriendsScreen, MeScreen, StreakMilestoneModal, SessionScreen, ShareStoryModal).
 * Handles Under-13 Child Safe Mode copy-only enforcement, transient feedback timers,
 * and ShareAnywhereModal fallback drawer state in one place.
 */
export function useUnifiedShare(feedbackDurationMs = 2000) {
  const [shareDrawerPayload, setShareDrawerPayload] = useState<SharePayload | null>(null);
  const [feedback, setFeedback] = useState<UnifiedShareFeedback>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const flashFeedback = useCallback(
    (kind: Exclude<UnifiedShareFeedback, null>, key?: string) => {
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
      setFeedback(kind);
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
      }, feedbackDurationMs);

      if (key) {
        if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
        setCopiedKey(key);
        copyTimerRef.current = window.setTimeout(() => {
          setCopiedKey(null);
        }, feedbackDurationMs);
      }
    },
    [feedbackDurationMs]
  );

  const copy = useCallback(
    async (value: string, key = 'default') => {
      await copyTextSafely(value);
      flashFeedback('copied', key);
    },
    [flashFeedback]
  );

  const share = useCallback(
    async (
      payload: SharePayload & { files?: File[] },
      options?: { childSafeCopyValue?: string; key?: string }
    ): Promise<'native' | 'web' | 'cancelled' | 'fallback' | 'copied'> => {
      if (payload.isChildSafe) {
        const fallbackValue =
          options?.childSafeCopyValue ??
          (payload.url ? `${payload.text} ${payload.url}` : payload.text);
        await copy(fallbackValue, options?.key ?? 'share');
        return 'copied';
      }
      const result = await triggerThreeTierShare(payload);
      if (result === 'fallback') {
        setShareDrawerPayload({
          title: payload.title,
          text: payload.text,
          url: payload.url,
          inviteCode: payload.inviteCode,
          dialogTitle: payload.dialogTitle,
          isChildSafe: payload.isChildSafe,
          imageBlob: payload.imageBlob ?? (payload.files?.[0] ?? undefined),
          imageFilename: payload.imageFilename ?? payload.files?.[0]?.name ?? 'knowiq-card.png',
          cardData: payload.cardData,
        });
      } else if (result === 'native' || result === 'web') {
        flashFeedback('shared', options?.key ?? 'share');
      }
      return result;
    },
    [copy, flashFeedback]
  );

  const closeShareDrawer = useCallback(() => {
    setShareDrawerPayload(null);
  }, []);

  return {
    shareDrawerPayload,
    feedback,
    copiedKey,
    share,
    copy,
    closeShareDrawer,
  };
}
