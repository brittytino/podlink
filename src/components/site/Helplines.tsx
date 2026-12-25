'use client';

import { MessageSquare, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { countryForTimeZone, DIRECTORY_URL, HELPLINES, smsHref, telHref } from '@/lib/helplines';
import { buttonStyles } from '../ui/button';
import { Field, Select } from '../ui/field';

export function Helplines() {
  const [code, setCode] = useState('');
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the time zone is only known in the browser, and never leaves it
    setCode(countryForTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone)?.code ?? '');
  }, []);
  const country = HELPLINES.find((c) => c.code === code);
  return (
    <div>
      <Field label="Country" className="max-w-sm">
        {(p) => (
          <Select {...p} value={code} onChange={(e) => setCode(e.target.value)}>
            <option value="">Another country</option>
            {HELPLINES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.country}
              </option>
            ))}
          </Select>
        )}
      </Field>
      {country && (
        <ul className="mt-5 grid gap-3">
          {country.lines.map((line) => (
            <li key={line.name} className="rounded-3xl border bg-card p-5 sm:flex sm:items-center sm:justify-between sm:gap-4">
              <div>
                <h2 className="text-xl font-bold">{line.name}</h2>
                {line.note && <p className="text-ink-soft">{line.note}</p>}
              </div>
              <div className="mt-3 flex flex-wrap gap-2 sm:mt-0">
                {line.call && (
                  <a href={telHref(line.call)} className={buttonStyles({ size: 'lg' })}>
                    <Phone aria-hidden /> Call {line.call}
                  </a>
                )}
                {line.text && (
                  <a href={smsHref(line.text)} className={buttonStyles({ size: 'lg', variant: 'outline' })}>
                    <MessageSquare aria-hidden /> Text {line.text.body && `${line.text.body} to `}
                    {line.text.to}
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-5 text-lg">
        {country?.emergency ? (
          <>
            In immediate danger, call{' '}
            <a href={telHref(country.emergency)} className="font-bold text-brand underline underline-offset-4">
              {country.emergency}
            </a>
            .{' '}
          </>
        ) : (
          'In immediate danger, call your local emergency number. '
        )}
        Lines in more countries, by phone, text and chat, are listed on{' '}
        <a href={code ? `${DIRECTORY_URL}/countries/${code.toLowerCase()}` : DIRECTORY_URL} className="font-bold text-brand underline underline-offset-4">
          Find A Helpline
        </a>
        .
      </p>
    </div>
  );
}
