import { auth } from '@/auth';
import { MiscClient } from './misc-client';

export default async function Misc() {
  const session = await auth();

  return <MiscClient />;
}
