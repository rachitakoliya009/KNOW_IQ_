import { getLocalDateKey } from '../engine/dailyPuzzle';

export const REMINDER_HOUR_OPTIONS: readonly { hour: number; label: string }[] = [
  { hour: 9, label: '9 AM' },
  { hour: 15, label: '3 PM' },
  { hour: 19, label: '7 PM' },
  { hour: 21, label: '9 PM' },
] as const;

export const COMEBACK_CLAIMED_STORAGE_KEY = 'knowiq_comeback_claimed_v1';
export const REMINDER_SENT_STORAGE_KEY = 'knowiq_reminder_sent_v1';
export const STREAK_NOTIFICATION_ID = 10042;
export const COMEBACK_SPARK_BONUS = 15;

export function normalizeReminderHour(hour: number | undefined): number {
  if (typeof hour !== 'number' || !Number.isFinite(hour)) return 19;
  const rounded = Math.round(hour);
  if (rounded < 6) return 6;
  if (rounded > 22) return 22;
  return rounded;
}

export function formatReminderHour(hour: number | undefined): string {
  const safe = normalizeReminderHour(hour);
  const preset = REMINDER_HOUR_OPTIONS.find((opt) => opt.hour === safe);
  if (preset) return preset.label;
  if (safe === 12) return '12 PM';
  if (safe > 12) return `${safe - 12} PM`;
  return `${safe} AM`;
}

function parseLocalDateKey(dateKey: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null;
  return new Date(year, month - 1, day);
}

/** Whole calendar-day difference between `lastActiveDateKey` and `now` (DST-safe via local midnight). */
export function getDaysSinceLastPlay(
  lastActiveDateKey: string | undefined,
  now: Date = new Date()
): number | null {
  if (!lastActiveDateKey) return null;
  const last = parseLocalDateKey(lastActiveDateKey);
  if (!last) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = today.getTime() - last.getTime();
  return Math.round(diffMs / 86_400_000);
}

/** True when a returning learner has missed at least 1 full calendar day and has not claimed today's bonus. */
export function shouldShowComebackBonus(params: {
  lastActiveDateKey: string | undefined;
  todayTasksCompleted: number;
  totalGamesPlayed: number;
  claimedDateKey: string | null;
  now?: Date;
}): boolean {
  const { lastActiveDateKey, todayTasksCompleted, totalGamesPlayed, claimedDateKey, now = new Date() } = params;
  if (totalGamesPlayed <= 0) return false;
  if (todayTasksCompleted > 0) return false;
  const todayKey = getLocalDateKey(now);
  if (claimedDateKey === todayKey) return false;
  const daysSince = getDaysSinceLastPlay(lastActiveDateKey, now);
  return daysSince !== null && daysSince >= 2;
}

/** True when reminders are on, today is untouched, and local time is approaching or past the reminder hour. */
export function shouldShowEveningReminderBanner(params: {
  enabled: boolean;
  reminderHour?: number;
  todayTasksCompleted: number;
  now?: Date;
}): boolean {
  const { enabled, reminderHour, todayTasksCompleted, now = new Date() } = params;
  if (!enabled) return false;
  if (todayTasksCompleted > 0) return false;
  const targetHour = normalizeReminderHour(reminderHour);
  const triggerHour = Math.max(15, targetHour - 2);
  return now.getHours() >= triggerHour;
}

export function loadComebackClaimedDate(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(COMEBACK_CLAIMED_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

export function saveComebackClaimedDate(dateKey: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(COMEBACK_CLAIMED_STORAGE_KEY, dateKey);
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function loadLastReminderSentDate(): string | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(REMINDER_SENT_STORAGE_KEY) : null;
  } catch {
    return null;
  }
}

export function saveLastReminderSentDate(dateKey: string): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(REMINDER_SENT_STORAGE_KEY, dateKey);
    }
  } catch {
    // Ignore storage quota errors
  }
}

interface CapacitorLocalNotificationsPlugin {
  requestPermissions?: () => Promise<{ display?: string }>;
  cancel?: (opts: { notifications: { id: number }[] }) => Promise<void>;
  schedule?: (opts: {
    notifications: {
      id: number;
      title: string;
      body: string;
      schedule:
        | { on: { hour: number; minute: number }; repeats: boolean; allowWhileIdle?: boolean }
        | { at: Date; allowWhileIdle?: boolean };
    }[];
  }) => Promise<void>;
}

function getCapacitorLocalNotifications(): CapacitorLocalNotificationsPlugin | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      Plugins?: { LocalNotifications?: CapacitorLocalNotificationsPlugin };
    };
  };
  const plugin = win.Capacitor?.Plugins?.LocalNotifications;
  if (!plugin || typeof plugin.schedule !== 'function') return null;
  if (typeof win.Capacitor?.isNativePlatform === 'function' && !win.Capacitor.isNativePlatform()) {
    return null;
  }
  return plugin;
}

export function getWebNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

export async function requestStreakNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  const native = getCapacitorLocalNotifications();
  if (native && typeof native.requestPermissions === 'function') {
    try {
      const res = await native.requestPermissions();
      return res.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }
  if (typeof window === 'undefined' || typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

function buildReminderCopy(currentStreak: number): { title: string; body: string } {
  if (currentStreak >= 2) {
    return {
      title: `Protect your ${currentStreak}-day KnowIQ streak`,
      body: 'One quick 2-minute round keeps your mind sharp and your flame lit.',
    };
  }
  return {
    title: 'Your daily KnowIQ round is ready',
    body: 'Play 2 quick minutes today to build your streak and earn Sparks.',
  };
}

/** Syncs the repeating daily reminder on native Capacitor Android/iOS builds when available. */
export async function syncDailyStreakNotificationSchedule(
  enabled: boolean,
  reminderHour: number | undefined,
  currentStreak: number
): Promise<'native' | 'web' | 'none'> {
  const native = getCapacitorLocalNotifications();
  if (native) {
    try {
      if (typeof native.cancel === 'function') {
        await native.cancel({ notifications: [{ id: STREAK_NOTIFICATION_ID }] });
      }
      if (!enabled) return 'native';
      const safeHour = normalizeReminderHour(reminderHour);
      const { title, body } = buildReminderCopy(currentStreak);
      await native.schedule?.({
        notifications: [
          {
            id: STREAK_NOTIFICATION_ID,
            title,
            body,
            schedule: {
              on: { hour: safeHour, minute: 0 },
              repeats: true,
              allowWhileIdle: true,
            },
          },
        ],
      });
      return 'native';
    } catch {
      return 'none';
    }
  }
  if (typeof window !== 'undefined' && typeof Notification !== 'undefined') {
    return 'web';
  }
  return 'none';
}

/** Sends a single gentle streak reminder right now via native LocalNotifications or Web Notification API. */
export async function sendStreakReminderNotification(
  currentStreak: number,
  customBody?: string
): Promise<'sent' | 'denied' | 'unsupported'> {
  const { title, body } = buildReminderCopy(currentStreak);
  const finalBody = customBody ?? body;

  const native = getCapacitorLocalNotifications();
  if (native) {
    try {
      await native.schedule?.({
        notifications: [
          {
            id: STREAK_NOTIFICATION_ID + 1,
            title,
            body: finalBody,
            schedule: {
              at: new Date(Date.now() + 1000),
              allowWhileIdle: true,
            },
          },
        ],
      });
      return 'sent';
    } catch {
      return 'denied';
    }
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'default') {
    const perm = await requestStreakNotificationPermission();
    if (perm !== 'granted') return 'denied';
  }
  try {
    new Notification(title, {
      body: finalBody,
      tag: 'knowiq-daily-streak',
    });
    return 'sent';
  } catch {
    return 'denied';
  }
}
