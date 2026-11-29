// Account + app preferences (kept in MainApp state; every value is used somewhere).

export const initialPrefs = {
  profile: {
    name: 'James Susanto',
    email: 'james@email.com',
    phone: '+62 812 3456 7890',
    title: 'Support Agent',
    status: 'online', // online | away | busy | offline
    color: '#EE4323',
  },
  notifications: {
    push: true,
    assigned: true,
    mentions: true,
    replies: true,
    sla: true,
    teamUpdates: false,
    dailySummary: true,
    sound: true,
    vibrate: true,
    quietHours: false,
    quietFrom: '22:00',
    quietTo: '07:00',
  },
  security: {
    twoFactor: false,
    biometric: true,
    passwordChanged: '3 months ago',
  },
  app: {
    blur: true,
    reduceMotion: false,
    autoAssign: true,
    maxTickets: 8,
    signatureOn: false,
    signature: '— James, Bornevia Support',
  },
};

export const STATUS_OPTIONS = [
  { key: 'online', label: 'Online', color: '#22C55E', hint: 'Receiving new tickets' },
  { key: 'away', label: 'Away', color: '#F5B041', hint: 'Back soon' },
  { key: 'busy', label: 'Busy', color: '#EE4323', hint: 'No new assignments' },
  { key: 'offline', label: 'Offline', color: '#9CA3AF', hint: 'Signed off for today' },
];

export const AVATAR_COLORS = ['#EE4323', '#1877F2', '#1DA851', '#D62976', '#7C5CFF', '#14171A', '#F5B041'];

export const QUIET_PRESETS = [
  { from: '21:00', to: '07:00' },
  { from: '22:00', to: '07:00' },
  { from: '23:00', to: '08:00' },
];

export const SESSIONS = [
  { id: 's1', device: 'Pixel 8 · Android 15', place: 'Jakarta, ID', when: 'This device', current: true },
  { id: 's2', device: 'Chrome · macOS', place: 'Jakarta, ID', when: 'Active 2h ago' },
  { id: 's3', device: 'Bornevia Desktop · Windows', place: 'Bandung, ID', when: 'Active yesterday' },
  { id: 's4', device: 'Safari · iPad', place: 'Surabaya, ID', when: 'Active 6 days ago' },
];

export const FAQ = [
  {
    q: 'How are tickets assigned to me?',
    a: 'When auto-assign is on, new tickets from your teams are assigned round-robin up to your ticket limit. Set your limit and turn auto-assign on or off in Settings.',
  },
  {
    q: 'How does the AI reply draft work?',
    a: 'Tap the ✦ button in a conversation. AI drafts a reply from the conversation; you can edit, format, make it shorter, friendlier or more formal before using it.',
  },
  {
    q: 'Can I reply with saved templates?',
    a: 'Yes. Tap + in the composer and choose Templates. Customer name and ticket number are filled in automatically.',
  },
  {
    q: 'Why am I not getting notifications?',
    a: 'Check Notifications in your profile: push must be on, and quiet hours mute alerts during the chosen time. Your status also matters — Busy and Offline pause new assignments.',
  },
  {
    q: 'How do I add someone to my team?',
    a: 'Open Teams, tap a team and use Add members. Team leads can also remove members or pause their assignments from the ⋯ menu.',
  },
  {
    q: 'Can I export reports?',
    a: 'Open Stats, tap any metric and use Export report, or export the whole overview from the preferences menu.',
  },
];

export const WHATS_NEW = [
  { title: 'AI reply drafts', body: 'Draft, edit and improve replies with AI right in the conversation.' },
  { title: 'Team details', body: 'See members, workload, queue and activity for every team.' },
  { title: 'Reports', body: 'Tap any stat for trends, channel breakdown and top agents.' },
  { title: 'Swipe between tabs', body: 'Swipe left or right to move between Tickets, Teams, Stats and Profile.' },
];

export const SUPPORT_EMAIL = 'support@bornevia.com';
export const APP_VERSION = '1.0.0 (prototype)';
