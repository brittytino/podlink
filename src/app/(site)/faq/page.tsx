import type { Metadata } from 'next';
import { Page } from '@/components/site/Page';

export const metadata: Metadata = { title: 'FAQ' };

const QUESTIONS = [
  ['Is it really free?', 'Yes. There are no paid plans, ads or in-app purchases. The code is open source under the MIT license.'],
  ['Is it anonymous?', 'To your pod, yes: they see the name you chose and nothing that identifies you. Whoever runs the server can technically see what is stored in its database, including your email address and chat. It is not end-to-end encrypted.'],
  ['What happens if I slip?', 'Your current streak starts again and your longest streak stays. Your pod can see your streak, but not what you answered or wrote in your note.'],
  ['I forgot to check in. Is my streak gone?', 'You can restore a missed day from the past week, up to three times a month.'],
  ['What if nobody matches me?', 'You start a new pod and the next people with a similar goal join you. You can also invite people to a private pod.'],
  ['Can I be in more than one pod?', 'Not at the moment. You can leave a pod and join another whenever you like.'],
  ['Is the AI companion a person?', 'No, never. It is marked as AI, it is optional, and it can be wrong. If you use it, your messages to it are sent to the AI service that the server has set up.'],
  ['Does this replace therapy or treatment?', 'No. It is people supporting each other. Please talk to a professional about addiction, withdrawal or your mental health.'],
  ['How old do I have to be?', '16 or older.'],
  ['Someone in my pod is being unkind.', 'Open the menu next to their message to report it or block them. They are not told who reported them.'],
];

export default function FaqPage() {
  return (
    <Page title="Questions people ask">
      {QUESTIONS.map(([q, a]) => (
        <details key={q} className="border-b py-4">
          <summary className="text-lg font-bold">{q}</summary>
          <p className="mt-2 mb-0">{a}</p>
        </details>
      ))}
    </Page>
  );
}
