"use client";

import React, { useState } from "react";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectItem,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { injectors, tools } from "@/data/pages/misc";
import { Card, CardContent } from "@/components/ui/card";

export const MiscClient: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<{ title: string; link: string }[]>([]);

  const getSolutions = (game: string) => {
    setLoading(true);

    switch (game) {
      case "Injectors":
        setItems(injectors);
        break;
      case "Tools":
        setItems(tools);
        break;
      default:
        setItems([]);
    }

    setTimeout(() => {
      setLoading(false);
    }, 300);
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-col">
        <h1 className="text-3xl font-bold">Find Tools</h1>
        <p className="text-sm text-muted-foreground">
          Check the tools available for your game.
        </p>

        <Select onValueChange={(value) => getSolutions(value)}>
          <SelectTrigger className="w-[300px] mt-2 rounded-lg">
            <SelectValue placeholder="Select the type of tool" />
          </SelectTrigger>
          <SelectContent className="rounded-lg">
            <SelectItem value="Injectors">Injectors</SelectItem>
            <SelectItem value="Tools">Tools</SelectItem>
          </SelectContent>
        </Select>

        {loading ? (
          <div className="mt-6 space-y-4">
            {[...Array(3)].map((_, index) => (
              <Skeleton key={index} className="h-4 w-[300px]" />
            ))}
          </div>
        ) : (
          <div className="mt-6 space-y-4 grid grid-cols-3 w-[67%] gap-4">
            {items.map((item, index) => (
              <Card key={index} className="flex flex-col mb-4 rounded-xl">
                <CardContent className="grow">
                  <h2 className="text-lg font-medium">{item.title}</h2>
                  <p className="text-sm text-muted-foreground">
                    Click here to{" "}
                    <a
                      className="underline text-primary"
                      href={item.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      download
                    </a>
                    .
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
