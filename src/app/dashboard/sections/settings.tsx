import { auth } from "@/auth";
import { hasRole } from "@/lib/roles";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Palette, 
  Bell, 
  Shield, 
  Key, 
  User
} from "lucide-react";

// Import des composants client
import { 
  AppearanceSettings, 
  NotificationSettingsBlock, 
  AccountSettingsBlock, 
  SecuritySettingsBlock 
} from "./settings-client";

export async function Settings() {
  const session = await auth();
  
  const [isAdmin, isVip, isPartner] = await Promise.all([
    hasRole('1182229673405599744'), 
    hasRole('1410028698136084571'), 
    hasRole('1315002620036775957') 
  ]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account settings and preferences
        </p>
      </div>

      {/* Settings Client Components */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Appearance Settings */}
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Appearance
            </h3>
            <p className="text-sm text-muted-foreground">
              Customize how the application looks and feels
            </p>
          </div>
          <AppearanceSettings />
        </div>

        {/* Notifications Settings */}
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </h3>
            <p className="text-sm text-muted-foreground">
              Control how you receive notifications
            </p>
          </div>
          <NotificationSettingsBlock />
        </div>

        {/* Account Settings */}
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <User className="h-5 w-5" />
              Account Information
            </h3>
            <p className="text-sm text-muted-foreground">
              Manage your account details
            </p>
          </div>
          <AccountSettingsBlock 
            user={session?.user} 
            initialUsername={session?.user?.name || ""}
            initialEmail={session?.user?.email || ""}
          />
        </div>

        {/* Permissions (replace Security block) */}
        <div className="rounded-lg border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Permissions
            </h3>
            <p className="text-sm text-muted-foreground">
              Your current role and available features
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {isAdmin && (
              <Badge variant="destructive" className="flex items-center gap-1 text-white">
                <Shield className="h-3 w-3" />
                Administrator
              </Badge>
            )}
            {isVip && (
              <Badge variant="secondary" className="flex items-center gap-1">
                <Key className="h-3 w-3" />
                VIP Member
              </Badge>
            )}
            {isPartner && (
              <Badge variant="outline" className="flex items-center gap-1">
                <User className="h-3 w-3" />
                Partner
              </Badge>
            )}
            {!isAdmin && !isVip && !isPartner && (
              <Badge variant="outline">
                Standard Member
              </Badge>
            )}
          </div>

          <Separator className="my-4" />

          <div className="space-y-2">
            <h4 className="text-sm font-medium">Available Features</h4>
            <div className="grid gap-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span>Access to all cheats and content</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-green-500" />
                <span>Download and use premium features</span>
              </div>
              {isVip && (
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-purple-500" />
                  <span>Exclusive VIP content and early access</span>
                </div>
              )}
              {isPartner && (
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-blue-500" />
                  <span>Partner benefits and special access</span>
                </div>
              )}
              {isAdmin && (
                <div className="flex items-center gap-2">
                  <div className="h-2 w-2 rounded-full bg-red-500" />
                  <span>Administrative privileges and controls</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      
    </div>
  );
}