import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';

export const metadata: Metadata = { title: 'Privacy' };

export default function PrivacyPage() {
  return (
    <Page title="Privacy" intro="What PodLink stores, who can see it, and how to get rid of it.">
      <h2>What’s stored</h2>
      <ul>
        <li>Your email address and a one-way hash of your password. With Google sign-in, only the email address.</li>
        <li>The name you pick, goal, time zone, usual hours, away note and picture if you add one.</li>
        <li>Check-ins, moods, private notes, streaks, badges and toolkit.</li>
        <li>Messages, pictures, reactions, support requests, reports and blocks.</li>
        <li>Short-lived counters that stop abuse. They hold hashed addresses, not your IP address itself.</li>
      </ul>
      <h2>Who can see it</h2>
      <p>Your pod sees your chosen name, picture, goal, streak, whether you checked in today, and what you send to the chat. Moderators see messages that were reported. Whoever runs this server can technically read its database. Chats are not end-to-end encrypted.</p>
      <h2>Who else is involved</h2>
      <p>Only services this server’s operator has turned on: an email provider, Google for sign-in or the “I’m not a robot” check, Cloudinary for pictures, your browser’s push service for notifications, and an AI provider. The AI provider receives your messages and goal if you use the companion, and the text of a message that gets reported. There is no advertising or analytics, and nothing is sold.</p>
      <h2 id="cookies">Cookies</h2>
      <p>Only the ones that keep you signed in and protect forms. Your theme and any invite code you open are kept in your browser.</p>
      <h2>Your choices</h2>
      <p>In Settings you can change your details, download everything as a file, or delete your account. Deleting erases your account, check-ins, notes, messages and toolkit from the live database right away. Backups kept by the operator may last longer.</p>
      <p>A message you delete is erased. A message removed by a moderator is hidden from the pod but kept, so that decision can be reviewed.</p>
      <h2>Other servers</h2>
      <p>Anyone can run PodLink. This page describes how the software works; the operator of a server is responsible for the data on it.</p>
      <p>Last updated 25 December 2026.</p>
    </Page>
  );
}
