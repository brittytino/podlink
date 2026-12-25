import type { Metadata } from 'next';
import { PageTitle } from '@/components/app/Shell';
import { Toolkit } from '@/components/app/Toolkit';
import { Breathing } from '@/components/Breathing';
import { Card } from '@/components/ui/card';
import { pageUser } from '@/lib/page-user';
import { prisma } from '@/lib/prisma';

export const metadata: Metadata = { title: 'Toolkit' };

export default async function ToolkitPage() {
  const user = await pageUser();
  const items = await prisma.crisisToolkitItem.findMany({
    where: { userId: user.id },
    orderBy: { orderPosition: 'asc' },
    select: { id: true, title: true, description: true },
  });
  return (
    <>
      <PageTitle note="What works for you, ready for when you need it. Only you can see it.">Your toolkit</PageTitle>
      <Card className="mb-6">
        <Breathing />
      </Card>
      <Toolkit items={items} />
    </>
  );
}
