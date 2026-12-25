import { z } from 'zod';
import { isTimeZone } from './calendar';
import { isGoal } from './goals';
import { checkText } from './moderation';

export const email = z
  .string('Enter your email address.')
  .trim()
  .toLowerCase()
  .max(254, 'Enter your email address.')
  .pipe(z.email('Enter an email address like name@example.com.'));

/** bcrypt ignores everything past 72 bytes, so a longer password would be weaker than it looks. */
export const password = z
  .string('Enter a password.')
  .min(10, 'Use at least 10 characters. A few random words work well.')
  .refine((value) => Buffer.byteLength(value) <= 72, 'Use a password of 72 characters or fewer.');

const publicText = (label: string, max: number) =>
  z
    .string()
    .trim()
    .max(max, `${label} can be up to ${max} characters.`)
    .superRefine((value, ctx) => {
      const verdict = checkText(value);
      if (!verdict.allowed) ctx.addIssue({ code: 'custom', message: `${label} includes a word that isn’t allowed.` });
    });

export const displayName = publicText('Your name', 30).refine((v) => v.length >= 2, 'Use at least 2 characters.');
export const podName = publicText('The pod name', 40).refine((v) => v.length >= 2, 'Give the pod a name.');
export const awayNote = publicText('Your away note', 300);

export const timezone = z.string().refine(isTimeZone, 'Pick a time zone from the list.');

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Pick a start and end time.');
export const availability = z.object({ start: time, end: time });

export const goal = z
  .object({
    goalType: z.enum(['QUIT_HABIT', 'BUILD_HABIT'], 'Choose whether you are quitting or building.'),
    goalCategory: z.string('Pick a goal.'),
    goalDescription: z.string().trim().max(280, 'Keep it under 280 characters.').optional(),
  })
  .refine((g) => isGoal(g.goalType, g.goalCategory), { message: 'Pick a goal from the list.', path: ['goalCategory'] });

export const id = z.uuid('That link doesn’t look right.');
export const day = z.iso.date('That isn’t a date.');
