export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {/* Preload LCP image - URL optimisée Next.js (w=1080 pour affichage 380px) */}
      <link
        rel="preload"
        as="image"
        href="/_next/image?url=%2Fimages%2Fblackops3demo.png&w=1080&q=75"
        fetchPriority="high"
      />
      {children}
    </>
  );
}
