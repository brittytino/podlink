// npm run admin -- person@example.com            make someone a moderator
// npm run admin -- person@example.com --remove   take it back
import { PrismaClient } from '@prisma/client';

const [email, flag] = process.argv.slice(2);
if (!email) {
  console.error('Usage: npm run admin -- person@example.com [--remove]');
  process.exit(1);
}
const prisma = new PrismaClient();
const role = flag === '--remove' ? 'MEMBER' : 'ADMIN';
const { count } = await prisma.user.updateMany({ where: { email: email.toLowerCase(), isAI: false }, data: { role } });
console.log(count ? `${email} is now ${role === 'ADMIN' ? 'a moderator' : 'a regular member'}.` : `There is no account for ${email}.`);
await prisma.$disconnect();
process.exit(count ? 0 : 1);
