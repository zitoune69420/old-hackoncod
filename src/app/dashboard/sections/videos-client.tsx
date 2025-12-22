"use client";

import { Video } from '@/types/video';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { CodeBracketIcon } from "@heroicons/react/24/outline";
import Image from "next/image";
import { useTranslations } from "@/hooks/use-translations";
import { toast } from "sonner";

interface VideosClientProps {
  videos: Video[];
}

export function VideosClient({ videos }: VideosClientProps) {
  const t = useTranslations("videos");

  const handleVideoClick = (video: Video) => {
    toast.success(t("toasts.videoOpened"));
    window.open(video.link, "_blank", "noopener,noreferrer");
  };

  const renderVideoCard = (video: Video) => (
    <Card
      key={video.id}
      className="cursor-pointer hover:shadow-lg transition-shadow rounded-xl"
      onClick={() => handleVideoClick(video)}
    >
      <CardHeader>
        <CodeBracketIcon className="size-4" strokeWidth={1} />
      </CardHeader>
      <CardContent className="text-left">
        <h2 className="mb-1 text-lg font-semibold truncate">{video.title}</h2>
        <p className="leading-snug text-sm text-muted-foreground truncate">
          {video.description}
        </p>
      </CardContent>
      <CardFooter className="justify-end pr-0 pb-0">
        <div className="w-full">
          <Image
            className="h-40 w-full rounded-l-md object-cover object-center"
            src={video.image || "https://shadcnblocks.com/images/block/placeholder-1.svg"}
            alt={video.title}
            width={160}
            height={160}
          />
        </div>
      </CardFooter>
    </Card>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
      {videos.map(renderVideoCard)}
    </div>
  );
}

