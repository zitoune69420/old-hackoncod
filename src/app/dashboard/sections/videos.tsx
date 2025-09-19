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

export default async function Videos() {
  const videos = await getVideos();

  const renderVideoCard = (video: Video) => (
    <Card
      key={video.id}
      className="cursor-pointer hover:shadow-lg transition-shadow rounded-xl"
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
        <a href={video.link} target="_blank" rel="noopener noreferrer" className="w-full">
          <Image
            className="h-40 w-full rounded-l-md object-cover object-center"
            src={video.img || "https://shadcnblocks.com/images/block/placeholder-1.svg"}
            alt={video.title}
            width={160}
            height={160}
          />
        </a>
      </CardFooter>
    </Card>
  );

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-col">
        <h1 className="text-3xl font-bold">Our Videos</h1>
        <p className="text-sm text-muted-foreground">
          Find all our videos of different cheats and games.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          {videos.map(renderVideoCard)}
        </div>
      </div>
    </div>
  );
}
