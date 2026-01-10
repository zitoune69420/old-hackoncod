import { getAccountBySlug } from "@/lib/database-shop";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "../../cheats/[slug]/product-detail-client";
import { auth } from "@/auth";

export default async function AccountProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getAccountBySlug(slug);
  const session = await auth();
  
  if (!product) {
    notFound();
  }
  
  return (
    <div className="container mx-auto py-8">
      <ProductDetailClient 
        product={product} 
        productType="account"
        userId={session?.user?.id || null}
      />
    </div>
  );
}

