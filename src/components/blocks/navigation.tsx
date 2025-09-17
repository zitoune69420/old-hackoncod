"use client"

import { Bars3Icon } from "@heroicons/react/24/solid";
import { useEffect, useState } from "react";

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import {
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
    navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from "@/components/ui/sheet";
import { features } from "@/data/blocks/navbar";
import Link from "next/link";

export default function Navigation() {
    const [hasScrolled, setHasScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            const scrollPosition = window.scrollY;
            setHasScrolled(scrollPosition > 0);
        };

        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <>
            <section className={`fixed w-full justify-center mx-auto flex p-4 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-xl z-50 transition-all duration-200 ${hasScrolled ? 'border-b' : ''}`}>
                <div className="container">
                    <nav className="flex items-center justify-between">
                        <a href="https://www.hackoncod.com" className="flex items-center gap-2">
                            <svg width="32" height="32" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <g clipPath="url(#clip0_231_648)">
                                    <path fillRule="evenodd" clipRule="evenodd" d="M100 33.6449C92.7738 33.6449 86.9159 39.5028 86.9159 46.729H53.271C53.271 20.9213 74.1923 0 100 0C125.808 0 146.729 20.9213 146.729 46.729C146.729 72.5367 125.808 93.4579 100 93.4579V59.8131C107.226 59.8131 113.084 53.9551 113.084 46.729C113.084 39.5028 107.226 33.6449 100 33.6449ZM166.355 100C166.355 92.7738 160.497 86.9159 153.271 86.9159L153.271 53.271C179.079 53.271 200 74.1923 200 100C200 125.808 179.079 146.729 153.271 146.729C127.463 146.729 106.542 125.808 106.542 100H140.187C140.187 107.226 146.045 113.084 153.271 113.084C160.497 113.084 166.355 107.226 166.355 100ZM46.729 113.084C39.5028 113.084 33.6449 107.226 33.6449 100C33.6449 92.7738 39.5028 86.9159 46.729 86.9159C53.9551 86.9159 59.8131 92.7738 59.8131 100H93.4579C93.4579 74.1923 72.5367 53.271 46.729 53.271C20.9213 53.271 0 74.1923 0 100C0 125.808 20.9213 146.729 46.729 146.729V113.084ZM100 166.355C107.226 166.355 113.084 160.497 113.084 153.271H146.729C146.729 179.079 125.808 200 100 200C74.1923 200 53.271 179.079 53.271 153.271C53.271 127.463 74.1923 106.542 100 106.542L100 140.187C92.7738 140.187 86.9159 146.045 86.9159 153.271C86.9159 160.497 92.7738 166.355 100 166.355Z" fill="url(#paint0_linear_231_648)" />
                                </g>
                                <defs>
                                    <linearGradient id="paint0_linear_231_648" x1="100" y1="0" x2="100" y2="200" gradientUnits="userSpaceOnUse">
                                        <stop stopColor="#52525B" />
                                        <stop offset="1" stopColor="#171717" />
                                    </linearGradient>
                                    <clipPath id="clip0_231_648">
                                        <rect width="200" height="200" fill="white" />
                                    </clipPath>
                                </defs>
                            </svg>
                            <span className="text-lg font-semibold tracking-tighter">
                                Hackoncod.com
                            </span>
                        </a>
                        <NavigationMenu className="hidden lg:block">
                            <NavigationMenuList>
                                <NavigationMenuItem>
                                    <NavigationMenuLink
                                        href="/"
                                        className={navigationMenuTriggerStyle() + " bg-transparent"}
                                    >
                                        Home
                                    </NavigationMenuLink>
                                </NavigationMenuItem>
                                {features.map((feature) => (
                                    <NavigationMenuItem key={feature.title}>
                                        {feature.items ? (
                                            <>
                                                <NavigationMenuTrigger className="bg-transparent">{feature.title}</NavigationMenuTrigger>
                                                <NavigationMenuContent>
                                                    <div className="grid w-[600px] grid-cols-2 p-3">
                                                        {feature.items.map((item) => (
                                                            <NavigationMenuLink
                                                                href={item.href}
                                                                key={item.title}
                                                                className="rounded-md p-3 transition-colors hover:bg-muted/70"
                                                            >
                                                                <div>
                                                                    <p className="mb-1 font-semibold text-foreground">
                                                                        {item.title}
                                                                    </p>
                                                                    <p className="text-sm text-muted-foreground">
                                                                        {item.description}
                                                                    </p>
                                                                </div>
                                                            </NavigationMenuLink>
                                                        ))}
                                                    </div>
                                                </NavigationMenuContent>
                                            </>
                                        ) : (
                                            <NavigationMenuLink
                                                href={feature.href}
                                                className={navigationMenuTriggerStyle() + " bg-transparent"}
                                            >
                                                {feature.title}
                                            </NavigationMenuLink>
                                        )}
                                    </NavigationMenuItem>
                                ))}
                            </NavigationMenuList>
                        </NavigationMenu>
                        {/* {session ? (
                            <div className="hidden items-center gap-4 lg:flex">
                                <span className="text-sm text-muted-foreground">
                                    {session.user?.name}
                                </span>
                                <Link href="/api/auth/signout">
                                    <Button variant="outline">
                                        Log out
                                    </Button>
                                </Link>
                            </div>
                        ) : ( */}
                            <div className="hidden items-center gap-4 lg:flex">
                                <Link href="/auth/login">
                                    <Button variant="ghost" className="rounded-full">
                                        Log in
                                    </Button>
                                </Link>
                                <Link href="/auth/signup">
                                    <Button className="rounded-full">
                                        Start for free</Button>
                                </Link>
                            </div>
                        {/* )} */}
                        <Sheet>
                            <SheetTrigger asChild className="lg:hidden">
                                <Button variant="outline" size="icon">
                                    <Bars3Icon className="h-4 w-4" />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="top" className="max-h-screen overflow-auto">
                                <SheetHeader>
                                    <SheetTitle>
                                        <a href="https://www.hackoncod.com" className="flex items-center gap-2">
                                            <svg width="32" height="32" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                <g clipPath="url(#clip0_231_648)">
                                                    <path fillRule="evenodd" clipRule="evenodd" d="M100 33.6449C92.7738 33.6449 86.9159 39.5028 86.9159 46.729H53.271C53.271 20.9213 74.1923 0 100 0C125.808 0 146.729 20.9213 146.729 46.729C146.729 72.5367 125.808 93.4579 100 93.4579V59.8131C107.226 59.8131 113.084 53.9551 113.084 46.729C113.084 39.5028 107.226 33.6449 100 33.6449ZM166.355 100C166.355 92.7738 160.497 86.9159 153.271 86.9159L153.271 53.271C179.079 53.271 200 74.1923 200 100C200 125.808 179.079 146.729 153.271 146.729C127.463 146.729 106.542 125.808 106.542 100H140.187C140.187 107.226 146.045 113.084 153.271 113.084C160.497 113.084 166.355 107.226 166.355 100ZM46.729 113.084C39.5028 113.084 33.6449 107.226 33.6449 100C33.6449 92.7738 39.5028 86.9159 46.729 86.9159C53.9551 86.9159 59.8131 92.7738 59.8131 100H93.4579C93.4579 74.1923 72.5367 53.271 46.729 53.271C20.9213 53.271 0 74.1923 0 100C0 125.808 20.9213 146.729 46.729 146.729V113.084ZM100 166.355C107.226 166.355 113.084 160.497 113.084 153.271H146.729C146.729 179.079 125.808 200 100 200C74.1923 200 53.271 179.079 53.271 153.271C53.271 127.463 74.1923 106.542 100 106.542L100 140.187C92.7738 140.187 86.9159 146.045 86.9159 153.271C86.9159 160.497 92.7738 166.355 100 166.355Z" fill="url(#paint0_linear_231_648)" />
                                                </g>
                                                <defs>
                                                    <linearGradient id="paint0_linear_231_648" x1="100" y1="0" x2="100" y2="200" gradientUnits="userSpaceOnUse">
                                                        <stop stopColor="#52525B" />
                                                        <stop offset="1" stopColor="#171717" />
                                                    </linearGradient>
                                                    <clipPath id="clip0_231_648">
                                                        <rect width="200" height="200" fill="white" />
                                                    </clipPath>
                                                </defs>
                                            </svg>
                                        </a>
                                    </SheetTitle>
                                </SheetHeader>
                                <Accordion type="single" collapsible className="space-y-2">
                                    {features.map((feature) => (
                                        <AccordionItem key={feature.title} value={feature.title}>
                                            <AccordionTrigger>{feature.title}</AccordionTrigger>
                                            <AccordionContent>
                                                {feature.items ? (
                                                    feature.items.map((item) => (
                                                        <NavigationMenuLink
                                                            href={item.href}
                                                            key={item.title}
                                                            className="rounded-md p-3 transition-colors hover:bg-muted/70"
                                                        >
                                                            <div>
                                                                <p className="mb-1 font-semibold text-foreground">
                                                                    {item.title}
                                                                </p>
                                                                <p className="text-sm text-muted-foreground">
                                                                    {item.description}
                                                                </p>
                                                            </div>
                                                        </NavigationMenuLink>
                                                    ))
                                                ) : (
                                                    <NavigationMenuLink
                                                        href={feature.href}
                                                        className="rounded-md p-3 transition-colors hover:bg-muted/70"
                                                    >
                                                        <div>
                                                            <p className="mb-1 font-semibold text-foreground">
                                                                {feature.title}
                                                            </p>
                                                            <p className="text-sm text-muted-foreground">
                                                                {feature.description}
                                                            </p>
                                                        </div>
                                                    </NavigationMenuLink>
                                                )}
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </SheetContent>
                        </Sheet>
                    </nav>
                </div>
            </section>
        </>
    );
}

