"use client";

import React, { useState } from "react";
import { Card, CardHeader } from "@/components/ui/card";
import { Discussion } from "@/types/discussion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ReactMarkdown from "react-markdown";
import { useTranslations } from "@/hooks/use-translations";
import { toast } from "sonner";

interface ForumClientProps {
  discussions: Discussion[];
}

export const ForumClient: React.FC<ForumClientProps> = ({ discussions }) => {
  const t = useTranslations("forum");
  const [selectedDiscussion, setSelectedDiscussion] = useState<Discussion | null>(null);

  const handleDiscussionClick = (discussionId: string) => {
    const discussion = discussions.find((d) => d.id === discussionId);
    if (discussion) {
      setSelectedDiscussion(discussion);
      toast.success(t("toasts.discussionOpened"));
    }
  };

  const renderDiscussionCard = (discussion: Discussion) => (
    <Card
      key={discussion.id}
      className="cursor-pointer hover:bg-accent transition-colors rounded-xl"
      onClick={() => handleDiscussionClick(discussion.id)}
    >
      <CardHeader>
        <h3 className="text-lg font-semibold truncate">
          {discussion.title}
        </h3>
        <p className="text-sm text-muted-foreground">
          {discussion.content && discussion.content?.length > 100
            ? discussion.content.slice(0, 100) + "..."
            : discussion.content || ""}
        </p>
        {discussion.created_at && (
          <p className="text-xs text-muted-foreground mt-2">
            {new Date(discussion.created_at).toLocaleDateString()}
          </p>
        )}
      </CardHeader>
    </Card>
  );

  const markdownComponents = {
    p: ({ ...props }) => (
      <p className="dark:text-neutral-300 text-neutral-800 leading-relaxed mb-6" {...props} />
    ),
    strong: ({ ...props }) => <strong className="font-extrabold" {...props} />,
    em: ({ ...props }) => (
      <em className="italic dark:text-neutral-600 text-neutral-800" {...props} />
    ),
    h1: ({ ...props }) => (
      <h1 className="text-3xl font-bold mt-6 mb-2 dark:text-neutral-100 text-neutral-800" {...props} />
    ),
    h2: ({ ...props }) => (
      <h2 className="text-2xl font-bold mt-5 mb-2 dark:text-neutral-100 text-neutral-800" {...props} />
    ),
    h3: ({ ...props }) => (
      <h3 className="text-xl font-bold mt-4 mb-2 dark:text-neutral-100 text-neutral-800" {...props} />
    ),
    a: ({ ...props }) => (
      <a
        className="text-blue-500 hover:underline dark:text-blue-400"
        target="_blank"
        rel="noopener noreferrer"
        {...props}
      />
    ),
    ul: ({ ...props }) => <ul className="list-disc ml-6 mb-4" {...props} />,
    ol: ({ ...props }) => <ol className="list-decimal ml-6 mb-4" {...props} />,
    li: ({ ...props }) => <li className="mb-2" {...props} />,
    blockquote: ({ ...props }) => (
      <blockquote className="bg-neutral-800 p-4 rounded-lg mt-4 mb-4" {...props} />
    ),
    code: ({ ...props }) => (
      <code className="bg-neutral-800 rounded px-1 font-mono text-sm" {...props} />
    ),
    pre: ({ ...props }) => (
      <pre className="bg-neutral-200 text-white p-4 rounded mt-4" {...props} />
    ),
    img: ({ src, alt, ...props }: any) => (
      <img src={src || ""} alt={alt || "Image"} className="rounded-md" {...props} />
    ),
  };

  return (
    <>
      <div className="grid grid-cols-1 gap-4">
        <div className="flex flex-col">
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("description")}
          </p>

          <div className="mt-6 space-y-4">
            {discussions.map(renderDiscussionCard)}
          </div>
        </div>
      </div>

      <Dialog
        open={!!selectedDiscussion}
        onOpenChange={() => setSelectedDiscussion(null)}
      >
        {selectedDiscussion && (
          <DialogContent className="sm:max-w-[800px] h-[80vh] flex flex-col rounded-xl">
            <DialogHeader className="flex-none p-4 pb-0">
              <DialogTitle className="text-4xl font-bold">
                {selectedDiscussion.title}
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-y-auto p-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <ReactMarkdown components={markdownComponents}>
                {selectedDiscussion.content}
              </ReactMarkdown>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
};
