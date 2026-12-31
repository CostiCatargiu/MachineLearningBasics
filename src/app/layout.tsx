import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { PythonLoaderPanel } from "@/components/python/PythonLoaderPanel";
import { SearchButton } from "@/components/SearchDialog";
import { ThemeToggle, themeScript } from "@/components/ThemeToggle";
import { AccountMenu } from "@/components/AccountMenu";
import { MotionNotice, MotionToggle } from "@/components/MotionControls";
import { MobileMenu } from "@/components/MobileMenu";
import { NavLinks } from "@/components/NavLinks";
import { CourseSidebar } from "@/components/CourseSidebar";
import { SiteFooter } from "@/components/SiteFooter";
import { motionScript } from "@/lib/motion";
import { GUIDE_CSS, guideScript } from "@/lib/guides";
import { codeFoldScript } from "@/lib/codefold";
import "katex/dist/katex.min.css";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Learn ML: Machine learning from first principles",
    template: "%s · Learn ML",
  },
  description:
    "Interactive lessons on machine learning and deep learning: neurons, gradient descent, CNNs, with runnable Python in the browser.",
};

const nav = [
  { href: "/lessons", label: "Course" },
  { href: "/paths", label: "Paths" },
  { href: "/overview", label: "Overview" },
  { href: "/applications", label: "Applications" },
  { href: "/history", label: "History" },
  { href: "/playground", label: "Playground" },
  { href: "/glossary", label: "Glossary" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: motionScript }} />
        <script dangerouslySetInnerHTML={{ __html: codeFoldScript }} />
        <script dangerouslySetInnerHTML={{ __html: guideScript }} />
        <style dangerouslySetInnerHTML={{ __html: GUIDE_CSS }} />
      </head>
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur">
          <nav className="mx-auto flex max-w-[1720px] items-center gap-3 px-4 py-2.5 sm:px-6">
            <MobileMenu>
              <div className="mb-6 space-y-1">
                <NavLinks items={nav} variant="drawer" />
              </div>
              <CourseSidebar />
            </MobileMenu>
            <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-accent to-accent-2 text-sm font-bold text-white">
                ML
              </span>
              <span className="hidden sm:inline">Learn ML</span>
            </Link>
            <div className="ml-4 hidden items-center gap-1 text-sm lg:flex">
              <NavLinks items={nav} variant="bar" />
            </div>
            <div className="ml-auto flex items-center gap-2">
              <SearchButton />
              <Link href="/guide" className="grid h-8 w-8 place-items-center rounded-lg text-base font-semibold text-foreground/70 hover:bg-soft-strong hover:text-foreground" aria-label="How to use this site" title="How to use this site">
                ?
              </Link>
              <MotionToggle />
              <ThemeToggle />
              <AccountMenu />
            </div>
          </nav>
        </header>
        <MotionNotice />
        <main className="flex-1">{children}</main>
        <PythonLoaderPanel />
        <SiteFooter />
      </body>
    </html>
  );
}
