"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, BarChart3, Users, Settings, Download, Star } from "lucide-react";
import { toast } from "sonner";

interface HomeClientProps {
  user?: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  isAdmin: boolean;
  isVip: boolean;
  isPartner: boolean;
  stats: {
    countCheats: number;
    countGames: number;
    countVideos: number;
    countReviews: number;
  };
  recentActivity: {
    lastCheatAdded?: { name: string } | null;
    lastGameAdded?: { title: string } | null;
    lastVideoAdded?: { title: string } | null;
  };
  activityDates: {
    cheatDate: Date;
    gameDate: Date;
    videoDate: Date;
  };
}

export function UserInfo({ 
  user, 
  isAdmin, 
  isVip, 
  isPartner 
}: { 
  user?: { name?: string | null; email?: string | null; image?: string | null };
  isAdmin: boolean;
  isVip: boolean;
  isPartner: boolean;
}) {
  if (!user) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="h-5 w-5" />
          Welcome back!
        </CardTitle>
        <CardDescription>
          Here's your account overview
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center space-x-4">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <img
              src={user.image || "/avatars/default.jpg"}
              alt={user.name || "User"}
              className="h-12 w-12 rounded-full"
            />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-semibold">{user.name}</h3>
            <p className="text-sm text-muted-foreground">{user.email}</p>
            <div className="flex space-x-2">
              {isAdmin && (
                <Badge variant="destructive">Admin</Badge>
              )}
              {isVip && (
                <Badge variant="secondary">VIP</Badge>
              )}
              {isPartner && (
                <Badge variant="outline">Partner</Badge>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function QuickStats({ stats }: { stats: { countCheats: number; countGames: number; countVideos: number; countReviews: number } }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Available Cheats</CardTitle>
          <div className="h-4 w-4 rounded-full bg-green-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.countCheats}</div>
          <p className="text-xs text-muted-foreground">+2 from last week</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Games</CardTitle>
          <div className="h-4 w-4 rounded-full bg-blue-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.countGames}</div>
          <p className="text-xs text-muted-foreground">Supported games</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Videos</CardTitle>
          <div className="h-4 w-4 rounded-full bg-purple-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.countVideos}</div>
          <p className="text-xs text-muted-foreground">+12 this month</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Reviews</CardTitle>
          <div className="h-4 w-4 rounded-full bg-orange-500" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{stats.countReviews}</div>
          <p className="text-xs text-muted-foreground">+5 this week</p>
        </CardContent>
      </Card>
    </div>
  );
}

export function RecentActivity({ 
  recentActivity, 
  activityDates 
}: { 
  recentActivity: { lastCheatAdded?: { name: string } | null; lastGameAdded?: { title: string } | null; lastVideoAdded?: { title: string } | null };
  activityDates: { cheatDate: Date; gameDate: Date; videoDate: Date };
}) {
  const formatDate = (date: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 24) {
      return `${diffInHours} hour${diffInHours > 1 ? 's' : ''}`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays} day${diffInDays > 1 ? 's' : ''}`;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5" />
          Recent Activity
        </CardTitle>
        <CardDescription>
          Latest updates and additions
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center space-x-3">
            <div className="h-2 w-2 rounded-full bg-green-500" />
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium">New cheat released</p>
              <p className="text-xs text-muted-foreground">{recentActivity.lastCheatAdded?.name}</p>
            </div>
            <span className="text-xs text-muted-foreground">{formatDate(activityDates.cheatDate)} ago</span>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="h-2 w-2 rounded-full bg-blue-500" />
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium">Game updated</p>
              <p className="text-xs text-muted-foreground">{recentActivity.lastGameAdded?.title}</p>
            </div>
            <span className="text-xs text-muted-foreground">{formatDate(activityDates.gameDate)} ago</span>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="h-2 w-2 rounded-full bg-purple-500" />
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium">New video uploaded</p>
              <p className="text-xs text-muted-foreground">{recentActivity.lastVideoAdded?.title}</p>
            </div>
            <span className="text-xs text-muted-foreground">{formatDate(activityDates.videoDate)} ago</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function AdminQuickActions({ isAdmin }: { isAdmin: boolean }) {
  const [loading, setLoading] = useState<string | null>(null);

  const handleQuickAction = async (action: string) => {
    setLoading(action);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setLoading(null);
    toast.success(`${action} action completed!`);
  };

  if (!isAdmin) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Admin Quick Actions
        </CardTitle>
        <CardDescription>
          Manage your platform efficiently
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 md:grid-cols-2">
          <Button 
            variant="outline" 
            className="h-auto p-4 justify-start"
            onClick={() => handleQuickAction("Add New Cheat")}
            disabled={loading === "cheat"}
          >
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                {loading === "cheat" ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-red-600 border-t-transparent" />
                ) : (
                  <Plus className="h-4 w-4 text-red-600" />
                )}
              </div>
              <div className="text-left">
                <p className="font-medium">Add New Cheat</p>
                <p className="text-sm text-muted-foreground">Upload and configure a new cheat</p>
              </div>
            </div>
          </Button>
          
          <Button 
            variant="outline" 
            className="h-auto p-4 justify-start"
            onClick={() => handleQuickAction("View Analytics")}
            disabled={loading === "analytics"}
          >
            <div className="flex items-center space-x-3">
              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                {loading === "analytics" ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                ) : (
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                )}
              </div>
              <div className="text-left">
                <p className="font-medium">View Analytics</p>
                <p className="text-sm text-muted-foreground">Check usage statistics</p>
              </div>
            </div>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

export default function HomeClient({ 
  user, 
  isAdmin, 
  isVip, 
  isPartner, 
  stats, 
  recentActivity, 
  activityDates 
}: HomeClientProps) {
  return (
    <div className="space-y-6">
      <UserInfo 
        user={user}
        isAdmin={isAdmin}
        isVip={isVip}
        isPartner={isPartner}
      />
      <QuickStats stats={stats} />
      <RecentActivity 
        recentActivity={recentActivity}
        activityDates={activityDates}
      />
      <AdminQuickActions isAdmin={isAdmin} />
    </div>
  );
}
