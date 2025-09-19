"use client";

import React, { useState } from "react";
import {
  Select,
  SelectContent,
  SelectTrigger,
  SelectValue,
  SelectItem,
} from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { injectors, tools } from '@/data/pages/misc';

export const MiscClient: React.FC = () => {
  const [selectedType, setSelectedType] = useState("injectors");

  const handleTypeChange = (value: string) => {
    setSelectedType(value);
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-col">
        <h1 className="text-3xl font-bold">Find Tools</h1>
        <p className="text-sm text-muted-foreground">
          Check the tools available for your game.
        </p>

        <Select value={selectedType} onValueChange={handleTypeChange}>
          <SelectTrigger className="w-[300px] mt-2 rounded-lg">
            <SelectValue placeholder="Select the type of tool" />
          </SelectTrigger>
          <SelectContent className="rounded-lg">
            <SelectItem value="injectors">Injectors</SelectItem>
            <SelectItem value="tools">Tools</SelectItem>
          </SelectContent>
        </Select>

        <div className="mt-6 space-y-4 grid grid-cols-3 w-[67%] gap-4">
          {/* Injectors */}
          <div className={`contents ${selectedType === "injectors" ? "" : "hidden"}`}>
            {injectors.map((item, index) => (
              <Card key={`injector-${index}`} className="flex flex-col mb-4 rounded-xl">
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

          {/* Tools */}
          <div className={`contents ${selectedType === "tools" ? "" : "hidden"}`}>
            {tools.map((item, index) => (
              <Card key={`tool-${index}`} className="flex flex-col mb-4 rounded-xl">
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
        </div>
      </div>
    </div>
  );
};
