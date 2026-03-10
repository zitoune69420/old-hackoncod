"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { signIn } from "next-auth/react";
import { DiscordLogo } from "@/components/client/layout/discord-logo";

interface LoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function LoginDialog({ open, onOpenChange }: LoginDialogProps) {
  const handleLogin = () => {
    signIn("discord", { callbackUrl: "/dashboard" });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Login required</DialogTitle>
          <DialogDescription>
            You must be logged in with Discord to send a suggestion.
            Please log in to continue.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleLogin} className="rounded-full">
            Log in with
            <DiscordLogo width={70} height={20} className="mt-0.5" />      
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

