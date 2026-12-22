import { AppLanguage } from '../types/knowiq';
import { getUiStrings } from '../data/uiStrings';
import { copyTextSafely } from './clipboard';

interface CapacitorSharePlugin {
  share(options: {
    title?: string;
    text?: string;
    url?: string;
    dialogTitle?: string;
  }): Promise<{ activityType?: string } | void>;
}

interface CapacitorBridgeWindow {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      Share?: CapacitorSharePlugin;
    };
  };
}

export type ShareSheetResult = 'native' | 'web' | 'cancelled' | 'fallback';

export interface SharePayload {
  title: string;
  text: string;
  url?: string;
  inviteCode?: string;
  dialogTitle?: string;
  isChildSafe?: boolean;
}

export function buildInviteUrl(inviteCode: string): string {
  const cleanCode = inviteCode.trim().toUpperCase();
  if (typeof window !== 'undefined' && window.location?.origin) {
    return cleanCode
      ? `${window.location.origin}/invite/${cleanCode}`
      : window.location.origin;
  }
  return cleanCode ? `https://knowiq.app/invite/${cleanCode}` : 'https://knowiq.app';
}

export function buildInviteShareText(lang: AppLanguage, inviteCode: string): string {
  const ui = getUiStrings(lang);
  const cleanCode = inviteCode.trim().toUpperCase();
  return ui.inviteShareBody.replace('{CODE}', cleanCode);
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildTelegramShareUrl(text: string, url?: string): string {
  const params = new URLSearchParams();
  if (url) params.set('url', url);
  params.set('text', text);
  return `https://t.me/share/url?${params.toString()}`;
}

export function buildXShareUrl(text: string, url?: string): string {
  const params = new URLSearchParams();
  params.set('text', text);
  if (url) params.set('url', url);
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}

export function buildFacebookShareUrl(url: string, quote?: string): string {
  const params = new URLSearchParams();
  params.set('u', url);
  if (quote) params.set('quote', quote);
  return `https://www.facebook.com/sharer/sharer.php?${params.toString()}`;
}

export function buildSmsShareUrl(text: string): string {
  return `sms:?body=${encodeURIComponent(text)}`;
}

export function buildEmailShareUrl(subject: string, body: string): string {
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function buildLinkedInShareUrl(text: string): string {
  return `https://www.linkedin.com/feed/?shareActive=true&mini=true&text=${encodeURIComponent(text)}`;
}

export function buildRedditShareUrl(text: string, url: string): string {
  const params = new URLSearchParams();
  params.set('url', url);
  params.set('title', text);
  return `https://www.reddit.com/submit?${params.toString()}`;
}

export type ShareChannelId =
  | 'whatsapp'
  | 'telegram'
  | 'x'
  | 'facebook'
  | 'sms'
  | 'email'
  | 'linkedin'
  | 'reddit';

export interface ShareChannelItem {
  id: ShareChannelId;
  label: string;
  href: string;
  isExternal: boolean;
}

export function buildShareChannels(
  payload: SharePayload,
  includeExtended = false
): ShareChannelItem[] {
  if (payload.isChildSafe) return [];
  const fullMessage = payload.url ? `${payload.text} ${payload.url}` : payload.text;
  const shareUrl = payload.url || 'https://knowiq.app';
  const base: ShareChannelItem[] = [
    {
      id: 'whatsapp',
      label: 'WhatsApp',
      href: buildWhatsAppShareUrl(fullMessage),
      isExternal: true,
    },
    {
      id: 'telegram',
      label: 'Telegram',
      href: buildTelegramShareUrl(payload.text, payload.url),
      isExternal: true,
    },
    {
      id: 'x',
      label: 'X / Twitter',
      href: buildXShareUrl(payload.text, payload.url),
      isExternal: true,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      href: buildFacebookShareUrl(shareUrl, payload.text),
      isExternal: true,
    },
    {
      id: 'sms',
      label: 'SMS / Text',
      href: buildSmsShareUrl(fullMessage),
      isExternal: false,
    },
    {
      id: 'email',
      label: 'Email',
      href: buildEmailShareUrl(payload.title, fullMessage),
      isExternal: false,
    },
  ];
  if (!includeExtended) return base;
  return [
    ...base,
    {
      id: 'linkedin',
      label: 'LinkedIn',
      href: buildLinkedInShareUrl(fullMessage),
      isExternal: true,
    },
    {
      id: 'reddit',
      label: 'Reddit',
      href: buildRedditShareUrl(payload.text, shareUrl),
      isExternal: true,
    },
  ];
}

export function buildInviteSharePayload(params: {
  lang: AppLanguage;
  inviteCode: string;
  isChildSafe?: boolean;
  dialogTitle?: string;
}): SharePayload {
  const ui = getUiStrings(params.lang);
  return {
    title: 'Join me on KnowIQ',
    text: buildInviteShareText(params.lang, params.inviteCode),
    url: buildInviteUrl(params.inviteCode),
    inviteCode: params.inviteCode,
    dialogTitle: params.dialogTitle ?? ui.shareLinkBtn,
    isChildSafe: Boolean(params.isChildSafe),
  };
}

export function buildChallengeShareText(
  lang: AppLanguage,
  scorePct: number,
  inviteCode: string
): string {
  const inviteLine = buildInviteShareText(lang, inviteCode);
  return `I scored ${scorePct}% on KnowIQ! Can you beat me? ${inviteLine}`;
}

function isUserCancelError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const maybeErr = err as { name?: string; message?: string };
  const name = String(maybeErr.name ?? '').toLowerCase();
  const msg = String(maybeErr.message ?? '').toLowerCase();
  return (
    name === 'aborterror' ||
    msg.includes('cancel') ||
    msg.includes('dismiss') ||
    msg.includes('abort')
  );
}

/**
 * 3-tier share bridge designed for Android Capacitor APKs, mobile browsers, and desktop:
 * 1. Native Capacitor Share plugin (opens Android system share sheet for WhatsApp, Instagram, Telegram, SMS, Email, etc.)
 * 2. Browser Web Share API (`navigator.share`, with optional `files` support)
 * 3. Returns `'fallback'` so the app opens the built-in `ShareAnywhereModal` drawer
 */
export async function triggerThreeTierShare(
  params: SharePayload & { files?: File[] }
): Promise<ShareSheetResult> {
  const { title, text, url, dialogTitle = 'Share KnowIQ', isChildSafe = false, files } = params;
  if (isChildSafe || typeof window === 'undefined') {
    return 'fallback';
  }

  // Tier 2 fast-path when caller explicitly provides PNG/media files and Web Share supports files
  const nav =
    typeof navigator !== 'undefined'
      ? (navigator as Navigator & { canShare?: (data: ShareData) => boolean })
      : undefined;
  if (
    files &&
    files.length > 0 &&
    nav &&
    typeof nav.share === 'function' &&
    typeof nav.canShare === 'function' &&
    nav.canShare({ files })
  ) {
    try {
      await nav.share({ files, title, text });
      return 'web';
    } catch (err) {
      if (isUserCancelError(err)) return 'cancelled';
    }
  }

  // Tier 1: Native Capacitor Android/iOS Share plugin
  const cap = (window as unknown as CapacitorBridgeWindow).Capacitor;
  const nativeShare = cap?.Plugins?.Share;
  if (nativeShare && typeof nativeShare.share === 'function') {
    try {
      await nativeShare.share({
        title,
        text,
        ...(url ? { url } : {}),
        dialogTitle,
      });
      return 'native';
    } catch (err) {
      if (isUserCancelError(err)) return 'cancelled';
      // Otherwise fall through to Web Share / in-app drawer
    }
  }

  // Tier 2: Web Share API
  if (nav && typeof nav.share === 'function') {
    try {
      await nav.share(url ? { title, text, url } : { title, text });
      return 'web';
    } catch (err) {
      if (isUserCancelError(err)) return 'cancelled';
      // Browser blocked or rejected share — fall through to in-app drawer
    }
  }

  // Tier 3: Open in-app Share Anywhere drawer
  return 'fallback';
}

export function canUseNativeOrWebShare(isChildSafe = false): boolean {
  if (isChildSafe || typeof window === 'undefined') return false;
  const cap = (window as unknown as CapacitorBridgeWindow).Capacitor;
  if (cap?.Plugins?.Share && typeof cap.Plugins.Share.share === 'function') return true;
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function';
}

export async function triggerNativeOrCopyShare(params: {
  title: string;
  text: string;
  url?: string;
  isChildSafe?: boolean;
}): Promise<'shared' | 'copied'> {
  const result = await triggerThreeTierShare(params);
  if (result === 'native' || result === 'web') return 'shared';
  if (result === 'cancelled') return 'shared';
  await copyTextSafely(params.url ? `${params.text} ${params.url}` : params.text);
  return 'copied';
}
