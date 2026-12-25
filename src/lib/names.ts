import { randomInt } from 'node:crypto';

const FIRST = [
  'Amber', 'Autumn', 'Bold', 'Brave', 'Breezy', 'Bright', 'Calm', 'Cedar', 'Clever', 'Copper', 'Coral',
  'Cosy', 'Curious', 'Dawn', 'Early', 'Gentle', 'Golden', 'Hazel', 'Honest', 'Indigo', 'Ivory', 'Jade',
  'Kind', 'Lively', 'Lucky', 'Maple', 'Mellow', 'Misty', 'Mossy', 'Noble', 'Olive', 'Patient', 'Pine',
  'Quiet', 'River', 'Rosy', 'Sage', 'Silver', 'Snowy', 'Steady', 'Sunny', 'Tidal', 'Velvet', 'Warm', 'Willow',
];
const SECOND = [
  'Badger', 'Beacon', 'Birch', 'Brook', 'Comet', 'Crane', 'Dolphin', 'Ember', 'Falcon', 'Fern', 'Finch',
  'Fox', 'Harbor', 'Hare', 'Heron', 'Ibis', 'Juniper', 'Kestrel', 'Kite', 'Lantern', 'Lark', 'Lynx',
  'Magpie', 'Meadow', 'Moth', 'Otter', 'Owl', 'Panda', 'Pebble', 'Penguin', 'Quail', 'Raven', 'Robin',
  'Seal', 'Sparrow', 'Starling', 'Swift', 'Tiger', 'Turtle', 'Walrus', 'Whale', 'Wren',
];
const PODS = [
  'Basecamp', 'Campfire', 'Constellation', 'Crossing', 'Garden', 'Harbor', 'Hearth', 'Horizon', 'Lighthouse',
  'Orchard', 'Porch', 'Summit', 'Tide', 'Trail', 'Treehouse', 'Workshop',
];

const pick = <T,>(list: T[]) => list[randomInt(list.length)];

/** A display name that says nothing about the person behind it. */
export const randomDisplayName = () => `${pick(FIRST)} ${pick(SECOND)}`;

export const randomPodName = () => `${pick(FIRST)} ${pick(PODS)}`;

/** Usernames are internal, unique, and never shown to other members. */
export const randomUsername = () =>
  `member_${Array.from({ length: 12 }, () => randomInt(36).toString(36)).join('')}`;

// No 0/O or 1/I/L, so codes survive being read out loud
const CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const randomInviteCode = () => Array.from({ length: 8 }, () => CODE[randomInt(CODE.length)]).join('');

export const normalizeInviteCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '');
