"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Save, Eye, EyeOff, Key } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "next-themes";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useColorTheme, type ColorTheme } from "@/hooks/use-color-theme";
import { useBackgroundVariant, type BackgroundVariant } from "@/hooks/use-background-variant";
import { Palette } from "lucide-react";

interface SettingsClientProps {
  user?: {
    name?: string | null;
    email?: string | null;
  };
}

// Composant Theme Selector
export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  const { colorTheme, setColorTheme, mounted: colorMounted } = useColorTheme();
  const { backgroundVariant, setBackgroundVariant, mounted: bgMounted } = useBackgroundVariant();
  const [mounted, setMounted] = useState(false);
  const [compactMode, setCompactMode] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const colorThemes: Array<{ value: ColorTheme; label: string; color: string }> = [
    { value: "blue", label: "Bleu", color: "#5865F2" },
    { value: "green", label: "Vert", color: "#57F287" },
    { value: "violet", label: "Violet", color: "#EB459E" },
    { value: "red", label: "Rouge", color: "#ED4245" },
    { value: "orange", label: "Orange", color: "#FAA61A" },
    { value: "pink", label: "Rose", color: "#FF73FA" },
    { value: "cyan", label: "Cyan", color: "#00D9FF" },
  ];

  const backgroundVariants: Array<{ value: BackgroundVariant; label: string; description: string }> = [
    { value: "default", label: "Par défaut", description: "Couleur de fond standard" },
    { value: "dark", label: "Sombre", description: "Fond sombre standard (mode sombre)" },
    { value: "darker", label: "Plus sombre", description: "Fond plus sombre (mode sombre)" },
    { value: "darkest", label: "Très sombre", description: "Fond très sombre (mode sombre)" },
    { value: "amoled", label: "AMOLED", description: "Fond noir pur pour écrans AMOLED (mode sombre)" },
    { value: "light", label: "Clair", description: "Fond clair (mode clair)" },
    { value: "lighter", label: "Plus clair", description: "Fond très clair (mode clair)" },
  ];

  const handleColorThemeChange = (value: string) => {
    setColorTheme(value as ColorTheme);
    const colorThemeLabel = colorThemes.find(t => t.value === value)?.label;
    toast.success(`Couleur changée en ${colorThemeLabel}`);
  };

  const handleBackgroundVariantChange = (value: string) => {
    setBackgroundVariant(value as BackgroundVariant);
    const bgVariantLabel = backgroundVariants.find(t => t.value === value)?.label;
    toast.success(`Couleur de fond changée en ${bgVariantLabel}`);

    // Forcer le mode clair/sombre selon la variante choisie
    if (value === "light" || value === "lighter") {
      setTheme("light");
    } else if (
      value === "dark" ||
      value === "darker" ||
      value === "darkest" ||
      value === "amoled"
    ) {
      setTheme("dark");
    }
  };

  const currentColorTheme = colorThemes.find(t => t.value === colorTheme) || colorThemes[0];
  const currentBgVariant = backgroundVariants.find(t => t.value === backgroundVariant) || backgroundVariants[0];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="color-theme">Couleur du thème</Label>
        {colorMounted && mounted ? (
          <Select value={colorTheme} onValueChange={handleColorThemeChange}>
            <SelectTrigger id="color-theme" className="w-full">
              <div className="flex items-center gap-2">
                <div 
                  className="h-4 w-4 rounded-full border-2 border-border" 
                  style={{ backgroundColor: currentColorTheme.color }}
                />
                <SelectValue>
                  {currentColorTheme.label}
                </SelectValue>
              </div>
            </SelectTrigger>
            <SelectContent>
              {colorThemes.map((colorThemeOption) => (
                <SelectItem key={colorThemeOption.value} value={colorThemeOption.value}>
                  <div className="flex items-center gap-2">
                    <div 
                      className="h-4 w-4 rounded-full border-2 border-border" 
                      style={{ backgroundColor: colorThemeOption.color }}
                    />
                    <span>{colorThemeOption.label}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="h-9 w-full rounded-md border bg-muted animate-pulse" />
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="background-variant">Couleur de fond</Label>
        {bgMounted && mounted ? (
          <Select value={backgroundVariant} onValueChange={handleBackgroundVariantChange}>
            <SelectTrigger id="background-variant" className="w-full">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4" />
                <SelectValue>
                  {currentBgVariant.label}
                </SelectValue>
              </div>
            </SelectTrigger>
            <SelectContent>
              {backgroundVariants.map((bgVariantOption) => (
                <SelectItem key={bgVariantOption.value} value={bgVariantOption.value}>
                  <div className="flex flex-col gap-1">
                    <span>{bgVariantOption.label}</span>
                    <span className="text-xs text-muted-foreground">{bgVariantOption.description}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="h-9 w-full rounded-md border bg-muted animate-pulse" />
        )}
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="compact-mode">Mode Compact</Label>
        <div className="flex items-center space-x-2">
          <Switch 
            id="compact-mode" 
            checked={compactMode}
            onCheckedChange={setCompactMode}
          />
          <Label htmlFor="compact-mode" className="text-sm text-muted-foreground">
            Utiliser un espacement compact et un texte plus petit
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
