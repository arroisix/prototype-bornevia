import React from 'react';
import EditProfilePage from './EditProfilePage';
import NotificationsPage from './NotificationsPage';
import PrivacyPage from './PrivacyPage';
import AppSettingsPage from './AppSettingsPage';
import HelpPage from './HelpPage';

const PAGES = {
  editProfile: EditProfilePage,
  notifications: NotificationsPage,
  privacy: PrivacyPage,
  settings: AppSettingsPage,
  help: HelpPage,
};

/** Pushed from the Profile tab via openPage('<key>'). */
export default function SettingsPage({ page, progress, onClose }) {
  const Page = PAGES[page] || AppSettingsPage;
  return <Page progress={progress} onClose={onClose} />;
}
