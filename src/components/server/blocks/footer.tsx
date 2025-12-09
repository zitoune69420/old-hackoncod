import Link from "next/link";

export default function Footer() {
  return (
    <footer className="py-20 dark:bg-neutral-900">
      <div className="max-w-[1440px] mx-auto w-full px-8">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8">
          <div className="md:col-span-2">
            <h2 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100 mb-4">Hack on COD</h2>
            <p className="text-neutral-500 dark:text-neutral-400 max-w-md">
              The best platform for COD cheats. Free and safe. Forever.
            </p>
          </div>

          <div className="text-end">
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-4">Products</h3>
            <ul className="space-y-2 text-sm text-neutral-500 dark:text-neutral-400">
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">Features</Link></li>
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">Pricing & Subscriptions</Link></li>
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">Documentation</Link></li>
            </ul>
          </div>

          <div className="text-end">
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-4">Support</h3>
            <ul className="space-y-2 text-sm text-neutral-500 dark:text-neutral-400">
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">Help</Link></li>
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">Contact</Link></li>
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">Status</Link></li>
            </ul>
          </div>

          <div className="text-end">
            <h3 className="font-semibold text-neutral-900 dark:text-neutral-100 mb-4">Social</h3>
            <ul className="space-y-2 text-sm text-neutral-500 dark:text-neutral-400">
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">Facebook</Link></li>
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">Instagram</Link></li>
              <li><Link href="#" className="hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors">LinkedIn</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-neutral-200 dark:border-neutral-800 mt-8 pt-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
          <p>© 2025 Hack on COD. All rights reserved.</p>
          <div className="mt-16">
            <img
              src="/images/giant-text.png"
              alt="Hack on COD"
              className="w-full h-auto max-w-screen transition-opacity dark:hidden"
            />
            <img
              src="/images/giant-text-dark.png"
              alt="Hack on COD"
              className="w-full h-auto max-w-screen transition-opacity hidden dark:block"
            />
          </div>
        </div>
      </div>
    </footer>
  );
}