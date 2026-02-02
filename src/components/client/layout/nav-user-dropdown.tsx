"use client";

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
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { MessageCircleDashed, User } from "lucide-react";
import { useSound } from "@/hooks/use-sound";

interface NavUserDropdownProps {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  labels: {
    user: string;
    myAccount: string;
    help: string;
    disconnect: string;
  };
  signOut: () => Promise<void>;
}

export function NavUserDropdown({ user, labels, signOut }: NavUserDropdownProps) {
  const playSound = useSound();

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              size="lg"
              className="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground cursor-pointer"
              onClick={() => playSound("click")}
            >
              <Avatar className="h-8 w-8 rounded-lg">
                <Image
                  src={user.image || "/avatars/omega-avatar.png"}
                  alt={user.name || labels.user}
                  width={32}
                  height={32}
                  className="rounded-lg"
                  unoptimized
                />
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">
                  {user.name}
                </span>
                <span className="truncate text-xs">
                  {user.email}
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
                    src={user.image || "/avatars/omega-avatar.png"}
                    alt={user.name || labels.user}
                    width={32}
                    height={32}
                    className="rounded-lg"
                    unoptimized
                  />
                </Avatar>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-semibold">
                    {user.name}
                  </span>
                  <span className="truncate text-xs">
                    {user.email}
                  </span>
                </div>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/dashboard?section=settings" onClick={() => playSound("click")}>
                  <User className="ml-1 mr-1 h-4 w-4" />
                  <span>{labels.myAccount}</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard?section=help" onClick={() => playSound("click")}>
                  <MessageCircleDashed className="ml-1 mr-1 h-4 w-4" />
                  <span>{labels.help}</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <form action={signOut}>
                <Button
                  type="submit"
                  variant="ghost"
                  className="justify-start p-0 h-auto w-full"
                  onClick={() => playSound("click")}
                >
                  <ArrowRightOnRectangleIcon className="-ml-2 mr-1 h-4 w-4" />
                  <span className="font-normal">{labels.disconnect}</span>
                </Button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
