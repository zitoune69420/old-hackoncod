import {
  ChatBubbleBottomCenterTextIcon,
  ArrowRightOnRectangleIcon,
  EllipsisVerticalIcon,
  UserIcon,
  PlusIcon,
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
import { auth, signOut } from "@/auth";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";

export async function NavUser() {
  const session = await auth();

  if (!session?.user) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton asChild>
            <Link href="/api/auth/signin/discord">
              <UserIcon className="h-4 w-4" />
              <span>Se connecter</span>
            </Link>
          </SidebarMenuButton>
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
                  alt={session.user.name || "User"}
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
            side="bottom"
            align="end"
            sideOffset={4}
          >
            <DropdownMenuLabel className="p-0 font-normal">
              <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                <Avatar className="h-8 w-8 rounded-lg">
                  <Image
                    src={session.user.image || "/avatars/omega-avatar.png"}
                    alt={session.user.name || "User"}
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
                <Link href="/dashboard?section=account">
                  <UserIcon className="mr-2 h-4 w-4" />
                  <span>Mon compte</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard?section=help">
                  <ChatBubbleBottomCenterTextIcon className="mr-2 h-4 w-4" />
                  <span>Aide</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <form action={async () => {
                "use server";
                await signOut();
              }}>
                <Button variant="ghost" className="w-full justify-start p-0 h-auto">
                  <ArrowRightOnRectangleIcon className="mr-2 h-4 w-4" />
                  <span>Se déconnecter</span>
                </Button>
              </form>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
