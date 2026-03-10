"use client";

import { Avatar } from "@/components/ui/avatar";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Image from "next/image";
import { EllipsisVerticalIcon } from "@heroicons/react/24/outline";
import { DiscordLogo } from "@/components/client/layout/discord-logo";
import { useSound } from "@/hooks/use-sound";

interface NavUserLoginProps {
  labels: {
    user: string;
    loginWith: string;
  };
  signIn: () => Promise<void>;
}

export function NavUserLogin({ labels, signIn }: NavUserLoginProps) {
  const playSound = useSound();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <form action={signIn}>
          <SidebarMenuButton
            type="submit"
            size="lg"
            className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground cursor-pointer"
            onClick={() => playSound("click")}
          >
            <Avatar className="h-8 w-8 rounded-lg">
              <Image
                src="/avatars/default.jpg"
                alt={labels.user}
                width={32}
                height={32}
                className="rounded-lg"
                unoptimized
              />
            </Avatar>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold flex items-center gap-2">
                {labels.loginWith}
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
