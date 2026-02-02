"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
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

  const successSoundRef = useRef<HTMLAudioElement | null>(null);
  const errorSoundRef = useRef<HTMLAudioElement | null>(null);
  const warningSoundRef = useRef<HTMLAudioElement | null>(null);
  const clickSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    successSoundRef.current = new Audio("/audio/success_sound.mp3");
    errorSoundRef.current = new Audio("/audio/fail_warning.mp3");
    warningSoundRef.current = new Audio("/audio/warning_sound.mp3");
    clickSoundRef.current = new Audio("/audio/click_button.mp3");
    const audios = [
      successSoundRef.current,
      errorSoundRef.current,
      warningSoundRef.current,
      clickSoundRef.current,
    ];
    audios.forEach((a) => { if (a) a.volume = 0.7; });
    return () => audios.forEach((a) => { if (a) a.pause(); });
  }, []);

  const playSound = useCallback((type: "success" | "error" | "warning" | "click") => {
    const audio =
      type === "success" ? successSoundRef.current
      : type === "error" ? errorSoundRef.current
      : type === "warning" ? warningSoundRef.current
      : clickSoundRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    } catch {}
  }, []);

  const handleDiscussionClick = (discussionId: string) => {
    playSound("click");
    const discussion = discussions.find((d) => d.id === discussionId);
    if (discussion) {
      setSelectedDiscussion(discussion);
      toast.success(t("toasts.discussionOpened"));
      playSound("success");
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
          <ReactMarkdown components={markdownComponents}>
          {discussion.content && discussion.content?.length > 100
            ? discussion.content.slice(0, 100) + "..."
            : discussion.content || ""}
          </ReactMarkdown>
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
      <p className="dark:text-neutral-300 text-neutral-800 leading-relaxed mb-4" {...props} />
    ),
    strong: ({ ...props }) => <strong className="font-bold dark:text-neutral-200 text-neutral-900" {...props} />,
    em: ({ ...props }) => (
      <em className="italic dark:text-neutral-400 text-neutral-700" {...props} />
    ),
    h1: ({ ...props }) => (
      <h1 className="text-3xl font-bold mt-8 mb-4 dark:text-neutral-100 text-neutral-900 border-b border-neutral-300 dark:border-neutral-700 pb-2" {...props} />
    ),
    h2: ({ ...props }) => (
      <h2 className="text-2xl font-bold mt-6 mb-3 dark:text-neutral-100 text-neutral-900 border-b border-neutral-300 dark:border-neutral-700 pb-2" {...props} />
    ),
    h3: ({ ...props }) => (
      <h3 className="text-xl font-bold mt-5 mb-2 dark:text-neutral-100 text-neutral-900" {...props} />
    ),
    h4: ({ ...props }) => (
      <h4 className="text-lg font-semibold mt-4 mb-2 dark:text-neutral-200 text-neutral-800" {...props} />
    ),
    h5: ({ ...props }) => (
      <h5 className="text-base font-semibold mt-3 mb-2 dark:text-neutral-200 text-neutral-800" {...props} />
    ),
    h6: ({ ...props }) => (
      <h6 className="text-sm font-semibold mt-2 mb-1 dark:text-neutral-300 text-neutral-700" {...props} />
    ),
    a: ({ href, children, ...props }: any) => (
      <a
        href={href}
        className="text-blue-500 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-300 underline"
        target="_blank"
        rel="noopener noreferrer"
        {...props}
      >
        {children}
      </a>
    ),
    ul: ({ ...props }) => <ul className="list-disc ml-6 mb-4 space-y-1" {...props} />,
    ol: ({ ...props }) => <ol className="list-decimal ml-6 mb-4 space-y-1" {...props} />,
    li: ({ ...props }) => <li className="mb-1" {...props} />,
    blockquote: ({ ...props }) => (
      <blockquote className="border-l-4 border-blue-500 dark:border-blue-400 bg-neutral-100 dark:bg-neutral-800 p-4 rounded-r-lg mt-4 mb-4 italic" {...props} />
    ),
    code: ({ className, children, ...props }: any) => {
      const isInline = !className;
      return isInline ? (
        <code className="bg-neutral-200 dark:bg-neutral-800 rounded px-1.5 py-0.5 font-mono text-sm text-red-600 dark:text-red-400" {...props}>
          {children}
        </code>
      ) : (
        <code className={`${className || ''} block bg-transparent text-inherit p-0 font-mono text-sm`} {...props}>
          {children}
        </code>
      );
    },
    pre: ({ children, ...props }: any) => {
      return (
        <pre className="bg-neutral-900 dark:bg-neutral-950 text-neutral-100 p-4 rounded-lg mt-4 mb-4 overflow-x-auto border border-neutral-800" {...props}>
          {children}
        </pre>
      );
    },
    img: ({ src, alt, ...props }: any) => (
      <img 
        src={src || ""} 
        alt={alt || "Image"} 
        className="rounded-md max-w-full h-auto my-4 shadow-lg" 
        {...props} 
      />
    ),
    hr: ({ ...props }) => (
      <hr className="my-6 border-neutral-300 dark:border-neutral-700" {...props} />
    ),
    table: ({ ...props }) => (
      <div className="overflow-x-auto my-4">
        <table className="min-w-full border-collapse border border-neutral-300 dark:border-neutral-700" {...props} />
      </div>
    ),
    thead: ({ ...props }) => (
      <thead className="bg-neutral-100 dark:bg-neutral-800" {...props} />
    ),
    tbody: ({ ...props }) => (
      <tbody className="bg-white dark:bg-neutral-900" {...props} />
    ),
    tr: ({ ...props }) => (
      <tr className="border-b border-neutral-300 dark:border-neutral-700" {...props} />
    ),
    th: ({ ...props }) => (
      <th className="border border-neutral-300 dark:border-neutral-700 px-4 py-2 text-left font-semibold dark:text-neutral-200 text-neutral-900" {...props} />
    ),
    td: ({ ...props }) => (
      <td className="border border-neutral-300 dark:border-neutral-700 px-4 py-2 dark:text-neutral-300 text-neutral-800" {...props} />
    ),
    input: ({ type, checked, ...props }: any) => {
      if (type === 'checkbox') {
        return (
          <input
            type="checkbox"
            checked={checked}
            disabled
            className="mr-2 accent-blue-500"
            {...props}
          />
        );
      }
      return <input type={type} {...props} />;
    },
    del: ({ ...props }) => (
      <del className="line-through text-neutral-500 dark:text-neutral-500" {...props} />
    ),
    ins: ({ ...props }) => (
      <ins className="underline decoration-green-500" {...props} />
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
        onOpenChange={(open) => {
          if (!open) playSound("click");
          setSelectedDiscussion(null);
        }}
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
                {selectedDiscussion.content
                  ?.replace(/\\r\\n/g, '\n')
                  .replace(/\\n/g, '\n')
                  .replace(/\\r/g, '\n')
                  .replace(/\r\n/g, '\n')
                  .replace(/\r/g, '\n') || ''}
              </ReactMarkdown>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </>
  );
};
