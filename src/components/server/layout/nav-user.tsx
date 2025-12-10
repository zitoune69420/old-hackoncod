import {
  ArrowRightOnRectangleIcon,
  EllipsisVerticalIcon,
} from "@heroicons/react/24/outline";

import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { auth, signOut, signIn } from "@/auth";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { MessageCircleDashed, User } from "lucide-react";
import { DiscordLogo } from "./discord-logo";
import { getTranslations } from "@/lib/i18n";

export async function NavUser() {
  const session = await auth();
  const t = await getTranslations("sidebar");
  
  if (!session?.user) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <form action={async () => {
            "use server";
            await signIn("discord");
          }}>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground cursor-pointer"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <Image
                  src="/avatars/default.jpg"
                  alt={t("user")}
                  width={32}
                  height={32}
                  className="rounded-lg"
                  unoptimized
                />
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold flex items-center gap-2">
                  {t("loginWith")}
                  <DiscordLogo width={60} height={20} className="mt-1" inverted />
                </span>
              </div>
              <EllipsisVerticalIcon className="ml-auto size-4" />
            </SidebarMenuButton>
          </form>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <Image
                  src={session.user.image || "/avatars/omega-avatar.png"}
                  alt={session.user.name || t("user")}
                  width={32}
                  height={32}
                  className="rounded-lg"
                  unoptimized
                />
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">
                  {session.user.name}
                </span>
                <span className="truncate text-xs">
                  {session.user.email}
                </span>
              </div>
              <EllipsisVerticalIcon className="ml-auto size-4" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
            side="right"
            align="end"
            sideOffset={8}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <Image
                    src={session.user.image || "/avatars/omega-avatar.png"}
                    alt={session.user.name || t("user")}
                    width={32}
                    height={32}
                    className="rounded-lg"
                    unoptimized
                  />
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">
                    {session.user.name}
                  </span>
                  <span className="truncate text-xs">
                    {session.user.email}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/dashboard?section=settings">
                  <User className="ml-1 mr-1 h-4 w-4" />
                  <span>{t("myAccount")}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard?section=help">
                  <MessageCircleDashed className="ml-1 mr-1 h-4 w-4" />
                  <span>{t("help")}</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <form action={async () => {
                "use server";
                await signOut();
              }}>
                <Button variant="ghost" className="justify-start p-0 h-auto w-full">
                  <ArrowRightOnRectangleIcon className="-ml-2 mr-1 h-4 w-4" />
                  <span className="font-normal">{t("disconnect")}</span>
                </Button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
