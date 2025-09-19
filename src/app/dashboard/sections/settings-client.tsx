"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Save, Eye, EyeOff, Key } from "lucide-react";
import { toast } from "sonner";
import Theme from "@/components/client/blocks/theme";

interface SettingsClientProps {
  user?: {
    name?: string | null;
    email?: string | null;
  };
}

// Composant Theme Selector
export function ThemeSelector() {
  const [compactMode, setCompactMode] = useState(false);

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="theme">Theme</Label>
        <div className="flex gap-2">
          <Theme variant="icon-text" />
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="compact-mode">Compact Mode</Label>
        <div className="flex items-center space-x-2">
          <Switch 
            id="compact-mode" 
            checked={compactMode}
            onCheckedChange={setCompactMode}
          />
          <Label htmlFor="compact-mode" className="text-sm text-muted-foreground">
            Use compact spacing and smaller text
          </Label>
        </div>
      </div>
    </div>
  );
}

// Composant Notification Settings
export function NotificationSettings() {
  const [toastNotifications, setToastNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(false);
  const [updateNotifications, setUpdateNotifications] = useState(true);

  const handleNotificationChange = (type: string, value: boolean) => {
    switch (type) {
      case 'toast':
        setToastNotifications(value);
        toast.success(value ? "Toast notifications enabled" : "Toast notifications disabled");
        break;
      case 'email':
        setEmailNotifications(value);
        toast.success(value ? "Email notifications enabled" : "Email notifications disabled");
        break;
      case 'update':
        setUpdateNotifications(value);
        toast.success(value ? "Update notifications enabled" : "Update notifications disabled");
        break;
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="toast-notifications">Toast Notifications</Label>
        <div className="flex items-center space-x-2">
          <Switch 
            id="toast-notifications" 
            checked={toastNotifications}
            onCheckedChange={(value) => handleNotificationChange('toast', value)}
          />
          <Label htmlFor="toast-notifications" className="text-sm text-muted-foreground">
            Show toast notifications for actions
          </Label>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="email-notifications">Email Notifications</Label>
        <div className="flex items-center space-x-2">
          <Switch 
            id="email-notifications" 
            checked={emailNotifications}
            onCheckedChange={(value) => handleNotificationChange('email', value)}
          />
          <Label htmlFor="email-notifications" className="text-sm text-muted-foreground">
            Receive notifications via email
          </Label>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="update-notifications">Update Notifications</Label>
        <div className="flex items-center space-x-2">
          <Switch 
            id="update-notifications" 
            checked={updateNotifications}
            onCheckedChange={(value) => handleNotificationChange('update', value)}
          />
          <Label htmlFor="update-notifications" className="text-sm text-muted-foreground">
            Get notified about new cheats and updates
          </Label>
        </div>
      </div>
    </div>
  );
}

// Composant Account Settings
export function AccountSettings({ 
  user, 
  initialUsername, 
  initialEmail 
}: { 
  user?: { name?: string | null; email?: string | null };
  initialUsername?: string;
  initialEmail?: string;
}) {
  const [accountInfo, setAccountInfo] = useState({
    username: initialUsername || user?.name || "",
    email: initialEmail || user?.email || ""
  });

  const [saving, setSaving] = useState({
    username: false,
    email: false
  });

  const handleSaveUsername = async () => {
    setSaving(prev => ({ ...prev, username: true }));
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(prev => ({ ...prev, username: false }));
    toast.success("Username updated successfully!");
  };

  const handleSaveEmail = async () => {
    setSaving(prev => ({ ...prev, email: true }));
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSaving(prev => ({ ...prev, email: false }));
    toast.success("Email updated successfully!");
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <div className="flex gap-2">
          <Input 
            id="username" 
            value={accountInfo.username}
            onChange={(e) => setAccountInfo(prev => ({ ...prev, username: e.target.value }))}
            className="flex-1"
          />
          <Button 
            variant="default" 
            size="sm"
            onClick={handleSaveUsername}
            disabled={saving.username}
          >
            {saving.username ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
            ) : (
              <Save className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <div className="flex gap-2">
          <Input 
            id="email" 
            type="email" 
            value={accountInfo.email}
            onChange={(e) => setAccountInfo(prev => ({ ...prev, email: e.target.value }))}
            className="flex-1"
          />
          <Button 
            variant="default" 
            size="sm"
            onClick={handleSaveEmail}
            disabled={saving.email}
          >
            {saving.email ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent" />
            ) : (
              <Save className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label>Account Status</Label>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">Active</Badge>
          <span className="text-sm text-muted-foreground">
            Last login: {new Date().toLocaleDateString()}
          </span>
        </div>
      </div>
    </div>
  );
}

// Composant Security Settings
export function SecuritySettings() {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: ""
  });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleUpdatePassword = async () => {
    if (passwords.new !== passwords.confirm) {
      toast.error("Passwords don't match!");
      return;
    }
    if (passwords.new.length < 6) {
      toast.error("Password must be at least 6 characters!");
      return;
    }

    setSavingPassword(true);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setSavingPassword(false);
    setPasswords({ current: "", new: "", confirm: "" });
    toast.success("Password updated successfully!");
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="current-password">Current Password</Label>
        <div className="relative">
          <Input 
            id="current-password" 
            type={showCurrentPassword ? "text" : "password"}
            placeholder="Enter current password"
            value={passwords.current}
            onChange={(e) => setPasswords(prev => ({ ...prev, current: e.target.value }))}
          />
          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShowCurrentPassword(!showCurrentPassword)}
          >
            {showCurrentPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="new-password">New Password</Label>
        <div className="relative">
          <Input 
            id="new-password" 
            type={showNewPassword ? "text" : "password"}
            placeholder="Enter new password"
            value={passwords.new}
            onChange={(e) => setPasswords(prev => ({ ...prev, new: e.target.value }))}
          />
          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShowNewPassword(!showNewPassword)}
          >
            {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="confirm-password">Confirm Password</Label>
        <div className="relative">
          <Input 
            id="confirm-password" 
            type={showConfirmPassword ? "text" : "password"}
            placeholder="Confirm new password"
            value={passwords.confirm}
            onChange={(e) => setPasswords(prev => ({ ...prev, confirm: e.target.value }))}
          />
          <Button 
            variant="ghost" 
            size="sm" 
            className="absolute right-0 top-0 h-full px-3"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
          >
            {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      
      <Button 
        className="w-full"
        onClick={handleUpdatePassword}
        disabled={savingPassword || !passwords.current || !passwords.new || !passwords.confirm}
      >
        {savingPassword ? (
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-background border-t-transparent mr-2" />
        ) : (
          <Key className="h-4 w-4 mr-2" />
        )}
        Update Password
      </Button>
    </div>
  );
}

// Composant principal qui utilise tous les autres
export default function SettingsClient({ user }: SettingsClientProps) {
  return (
    <div className="space-y-6">
      <ThemeSelector />
      <NotificationSettings />
      <AccountSettings user={user} />
      <SecuritySettings />
    </div>
  );
}

// Composants individuels pour les blocs séparés
export function AppearanceSettings() {
  return <ThemeSelector />;
}

export function NotificationSettingsBlock() {
  return <NotificationSettings />;
}

export function AccountSettingsBlock({ 
  user, 
  initialUsername, 
  initialEmail 
}: { 
  user?: { name?: string | null; email?: string | null };
  initialUsername?: string;
  initialEmail?: string;
}) {
  return <AccountSettings 
    user={user} 
    initialUsername={initialUsername}
    initialEmail={initialEmail}
  />;
}

export function SecuritySettingsBlock() {
  return <SecuritySettings />;
}
