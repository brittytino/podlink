import type { Metadata } from 'next';
import { VerifyForm } from '@/components/AuthForms';

export const metadata: Metadata = { title: 'Confirm your email' };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ token?: string; email?: string }> }) {
  return <VerifyForm {...await searchParams} />;
}
