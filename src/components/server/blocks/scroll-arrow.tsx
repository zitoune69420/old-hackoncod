import React from "react";
import { ChevronDown } from "lucide-react";

export function ScrollArrow() {
  return (
    <div className="relative -mt-20 mb-20 flex justify-center">
      <a href="#features" className="animate-bounce">
        <ChevronDown className="text-muted-foreground size-6" />
      </a>
    </div>
  );
}

