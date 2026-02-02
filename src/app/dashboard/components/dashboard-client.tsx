import { SectionRouter } from "./section-router";

interface DashboardClientProps {
  searchParams: Promise<{ section?: string; orderId?: string }>;
}

export async function DashboardClient({ searchParams }: DashboardClientProps) {
  const params = await searchParams;
  const section = params?.section || 'home';
  
  const searchParamsObj: Record<string, string | string[] | undefined> = {};
  if (params?.section) searchParamsObj.section = params.section;
  if (params?.orderId) searchParamsObj.orderId = params.orderId;

  return <SectionRouter section={section} searchParams={searchParamsObj} />;
}
