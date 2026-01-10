import { getCheatBySlug } from "@/lib/database-shop";
import { notFound } from "next/navigation";
import { ProductDetailClient } from "./product-detail-client";
import { auth } from "@/auth";

export default async function CheatProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getCheatBySlug(slug);
  const session = await auth();
  
  if (!product) {
    notFound();
  }
  
  return (
    <div className="container mx-auto py-8">
      <ProductDetailClient 
        product={product} 
        productType="cheat"
        userId={session?.user?.id || null}
      />
    </div>
  );
}

