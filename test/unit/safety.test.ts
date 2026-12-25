import { afterEach, describe, expect, it, vi } from 'vitest';
import { companionReply, COMPANION_OFFLINE } from '@/lib/ai';
import { countryForTimeZone, HELPLINES, smsHref, telHref } from '@/lib/helplines';
import { checkText, isClearlyAbusive } from '@/lib/moderation';
import { mayBeInDanger, SAFETY_REPLY } from '@/lib/safety';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('mayBeInDanger', () => {
  it.each([
    'I want to die',
    "i don't want to be here anymore",
    'I don’t want to live',
    'thinking about suicide again',
    'I might hurt myself tonight',
    "I can't go on like this",
    'everyone would be better off without me',
    'i want to end it all',
  ])('notices: %s', (text) => expect(mayBeInDanger(text)).toBe(true));

  it.each([
    'This exam is killing me',
    "I can't go on holiday this year",
    'I slipped today and feel awful',
    'dying for a cigarette',
    'I want to quit porn',
    'No reason to celebrate yet, day 2',
  ])('leaves alone: %s', (text) => expect(mayBeInDanger(text)).toBe(false));
});

describe('checkText', () => {
  it('lets people talk about what they are dealing with', () => {
    for (const text of ['I watched porn again', 'sex addiction is hard', 'fuck this, day one again', 'I had a fag at lunch', 'a raccoon ate my lunch', 'spicy food', 'Niger is a country']) {
      expect(checkText(text), text).toEqual({ allowed: true });
    }
  });
  it('blocks slurs, including thinly disguised ones', () => {
    expect(checkText('you f\u200baggot').allowed).toBe(false);
    expect(checkText('f@ggots').allowed).toBe(false);
  });
  it('can block swearing where a community wants that', () => {
    vi.stubEnv('BLOCK_PROFANITY', 'true');
    expect(checkText('oh fuck').allowed).toBe(false);
    expect(checkText('Scunthorpe').allowed).toBe(true);
  });
  it('leaves reports for a person when there is no AI', async () => {
    expect(await isClearlyAbusive('you are annoying')).toBe(false);
  });
});

describe('companion', () => {
  it('answers danger with the fixed safety message and never calls the AI', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    vi.stubEnv('AI_BASE_URL', 'http://ai.test/v1');
    vi.stubEnv('AI_MODEL', 'test');
    expect(await companionReply('Quiet Otter', null, [{ fromCompanion: false, text: 'I want to die' }])).toBe(SAFETY_REPLY);
    expect(fetch).not.toHaveBeenCalled();
  });
  it('says so when the AI cannot be reached, instead of making something up', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('down')));
    vi.stubEnv('AI_BASE_URL', 'http://ai.test/v1');
    vi.stubEnv('AI_MODEL', 'test');
    expect(await companionReply('Quiet Otter', null, [{ fromCompanion: false, text: 'rough day' }])).toBe(COMPANION_OFFLINE);
  });
  it('talks to any OpenAI-compatible server', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: ' Hello there. ' } }] }));
    vi.stubGlobal('fetch', fetch);
    vi.stubEnv('AI_BASE_URL', 'http://ai.test/v1/');
    vi.stubEnv('AI_MODEL', 'test');
    expect(await companionReply('Quiet Otter', 'Smoking', [{ fromCompanion: false, text: 'hi' }])).toBe('Hello there.');
    expect(fetch.mock.calls[0][0]).toBe('http://ai.test/v1/chat/completions');
  });
});

describe('helplines', () => {
  it('has something to call or text for every line, with links that work', () => {
    for (const { country, lines } of HELPLINES) {
      expect(lines.length, country).toBeGreaterThan(0);
      for (const line of lines) {
        expect(line.call || line.text, line.name).toBeTruthy();
        if (line.call) expect(telHref(line.call)).toMatch(/^tel:\+?\d{3,}$/);
      }
    }
    expect(smsHref({ to: '741741', body: 'HOME' })).toBe('sms:741741?body=HOME');
  });
  it('guesses the country from the time zone and admits when it cannot', () => {
    expect(countryForTimeZone('Asia/Kolkata')?.code).toBe('IN');
    expect(countryForTimeZone('Australia/Perth')?.code).toBe('AU');
    expect(countryForTimeZone('Africa/Nairobi')).toBeNull();
  });
});
