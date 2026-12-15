export interface PlatformLimitEntry {
  id: string;
  platform: string;
  type: string;
  typeKey: string;
  limit: number;
  sourceUrl: string;
}

export interface PlatformLimitCategory {
  id: 'messaging' | 'social';
  title: string;
  titleKey: string;
  typeColumnLabel: string;
  typeColumnKey: string;
  entries: PlatformLimitEntry[];
}

export interface PlatformLimitSource {
  label: string;
  labelKey?: string;
  url: string;
}

export const PLATFORM_LIMITS_LAST_REVIEWED = 'December 15, 2026';
export const PLATFORM_LIMITS_LAST_REVIEWED_ISO = '2026-12-15';

export const PLATFORM_LIMIT_CATEGORIES: PlatformLimitCategory[] = [
  {
    id: 'messaging',
    title: 'Messaging and live chat',
    titleKey: 'reference.categories.messaging.title',
    typeColumnLabel: 'Message type',
    typeColumnKey: 'reference.categories.messaging.typeColumn',
    entries: [
      {
        id: 'discord-standard',
        platform: 'Discord',
        type: 'Standard / Nitro Basic',
        typeKey: 'reference.types.discordStandard',
        limit: 2000,
        sourceUrl:
          'https://support.discord.com/hc/en-us/articles/33694251638295-Discord-Account-Caps-Server-Caps-and-More',
      },
      {
        id: 'discord-nitro',
        platform: 'Discord',
        type: 'Nitro',
        typeKey: 'reference.types.discordNitro',
        limit: 4000,
        sourceUrl:
          'https://support.discord.com/hc/en-us/articles/33694251638295-Discord-Account-Caps-Server-Caps-and-More',
      },
      {
        id: 'telegram-bot-api',
        platform: 'Telegram',
        type: 'Text message — Bot API',
        typeKey: 'reference.types.telegramBotApi',
        limit: 4096,
        sourceUrl: 'https://core.telegram.org/bots/api',
      },
      {
        id: 'facebook-messenger',
        platform: 'Facebook Messenger',
        type: 'Reported messaging limit',
        typeKey: 'reference.types.facebookMessenger',
        limit: 2000,
        sourceUrl:
          'https://statusbrew.com/changelog/remaining-character-count-is-now-shown-when-sending-private-replies-on',
      },
      {
        id: 'instagram-dm',
        platform: 'Instagram',
        type: 'Reported direct-message limit',
        typeKey: 'reference.types.instagramDm',
        limit: 1000,
        sourceUrl:
          'https://statusbrew.com/changelog/remaining-character-count-is-now-shown-when-sending-private-replies-on',
      },
      {
        id: 'slack-api',
        platform: 'Slack',
        type: 'Recommended API message length',
        typeKey: 'reference.types.slackApi',
        limit: 4000,
        sourceUrl:
          'https://docs.slack.dev/reference/methods/chat.postMessage/',
      },
      {
        id: 'twitch-chat',
        platform: 'Twitch',
        type: 'Chat message',
        typeKey: 'reference.types.twitchChat',
        limit: 500,
        sourceUrl: 'https://dev.twitch.tv/docs/api/reference/chat',
      },
      {
        id: 'youtube-live-chat',
        platform: 'YouTube',
        type: 'Live chat',
        typeKey: 'reference.types.youtubeLiveChat',
        limit: 200,
        sourceUrl: 'https://support.google.com/youtube/answer/15270973',
      },
    ],
  },
  {
    id: 'social',
    title: 'Social media posts',
    titleKey: 'reference.categories.social.title',
    typeColumnLabel: 'Post type',
    typeColumnKey: 'reference.categories.social.typeColumn',
    entries: [
      {
        id: 'linkedin-post',
        platform: 'LinkedIn',
        type: 'Standard post',
        typeKey: 'reference.types.standardPost',
        limit: 3000,
        sourceUrl: 'https://www.linkedin.com/help/linkedin/answer/a528176',
      },
      {
        id: 'threads-post',
        platform: 'Threads',
        type: 'Standard post',
        typeKey: 'reference.types.standardPost',
        limit: 500,
        sourceUrl:
          'https://about.fb.com/news/2025/09/attach-text-threads-posts-share-longer-perspectives/',
      },
      {
        id: 'mastodon-post',
        platform: 'Mastodon',
        type: 'Default post limit',
        typeKey: 'reference.types.defaultPostLimit',
        limit: 500,
        sourceUrl: 'https://docs.joinmastodon.org/user/posting/',
      },
      {
        id: 'bluesky-post',
        platform: 'Bluesky',
        type: 'Standard post',
        typeKey: 'reference.types.standardPost',
        limit: 300,
        sourceUrl:
          'https://www.trackmedia.app/blog/bluesky-character-limit',
      },
      {
        id: 'x-twitter-post',
        platform: 'X (Twitter)',
        type: 'Standard post',
        typeKey: 'reference.types.standardPost',
        limit: 280,
        sourceUrl: 'https://docs.x.com/fundamentals/counting-characters',
      },
    ],
  },
];

export const PLATFORM_LIMIT_SOURCES: PlatformLimitSource[] = [
  {
    label: 'Discord',
    url: 'https://support.discord.com/hc/en-us/articles/33694251638295-Discord-Account-Caps-Server-Caps-and-More',
  },
  {
    label: 'Telegram',
    url: 'https://core.telegram.org/bots/api',
  },
  {
    label: 'Slack',
    url: 'https://docs.slack.dev/reference/methods/chat.postMessage/',
  },
  {
    label: 'Twitch',
    url: 'https://dev.twitch.tv/docs/api/reference/chat',
  },
  {
    label: 'YouTube',
    url: 'https://support.google.com/youtube/answer/15270973',
  },
  {
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/help/linkedin/answer/a528176',
  },
  {
    label: 'Threads',
    url: 'https://about.fb.com/news/2025/09/attach-text-threads-posts-share-longer-perspectives/',
  },
  {
    label: 'Mastodon',
    url: 'https://docs.joinmastodon.org/user/posting/',
  },
  {
    label: 'Bluesky',
    url: 'https://www.trackmedia.app/blog/bluesky-character-limit',
  },
  {
    label: 'X',
    url: 'https://docs.x.com/fundamentals/counting-characters',
  },
  {
    label: 'Messenger and Instagram',
    labelKey: 'reference.sources.messengerAndInstagram',
    url: 'https://statusbrew.com/changelog/remaining-character-count-is-now-shown-when-sending-private-replies-on',
  },
];

export const PLATFORM_LIMIT_NOTE_KEYS: string[] = [
  'reference.notes.subjectToChange',
  'reference.notes.mayVary',
  'reference.notes.reportedLimits',
  'reference.notes.slackTruncation',
  'reference.notes.countingDifferences',
  'reference.notes.utf16Note',
];

export const PLATFORM_LIMIT_NOTES: string[] = [
  'Platform limits are subject to change.',
  'Limits may vary by subscription, server, account type, and message type.',
  'Messenger and Instagram limits are reported limits rather than independently confirmed consumer-app specifications.',
  'Slack recommends 4,000 characters for API message text, but truncates messages above 40,000 characters.',
  'Different platforms may count Unicode characters, emojis, URLs, bytes, and formatting differently.',
  "PartLine counts characters using JavaScript UTF-16 code units, so its numerical settings do not guarantee compliance with every platform's specialized counting rules.",
];
