import { getDiscussions } from '@/lib/database';
import { ForumClient } from './forum-client';

interface Discussion {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
}

export default async function Forum() {
  const discussions = await getDiscussions();

  return <ForumClient discussions={discussions} />;
}
