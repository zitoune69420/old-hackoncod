import { getVideos } from '@/lib/database';
import { Video } from '@/types/video';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { CodeBracketIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import { getTranslations } from "@/lib/i18n";
import { VideosClient } from "./videos-client";

export default async function Videos() {
  const [videos, t] = await Promise.all([getVideos(), getTranslations("videos")]) as [any, (key: string) => string];

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-col">
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("description")}
        </p>

        <VideosClient videos={videos} />
      </div>
    </div>
  );
}
