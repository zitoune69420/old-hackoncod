"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";

// Complete list of Call of Duty games (sorted alphabetically)
const ALL_CALL_OF_DUTY_GAMES = [
  "Call of Duty",
  "Call of Duty 2",
  "Call of Duty 3",
  "Call of Duty 4: Modern Warfare (2007)",
  "Call of Duty: Advanced Warfare",
  "Call of Duty: Black Ops",
  "Call of Duty: Black Ops 2",
  "Call of Duty: Black Ops 3",
  "Call of Duty: Black Ops 4",
  "Call of Duty: Black Ops 6",
  "Call of Duty: Black Ops 7",
  "Call of Duty: Black Ops Cold War",
  "Call of Duty: Ghosts",
  "Call of Duty: Infinite Warfare",
  "Call of Duty: Mobile",
  "Call of Duty: Modern Warfare (2019)",
  "Call of Duty: Modern Warfare 2 (2009)",
  "Call of Duty: Modern Warfare 2 (2022)",
  "Call of Duty: Modern Warfare 3 (2011)",
  "Call of Duty: Modern Warfare 3 (2023)",
  "Call of Duty: Modern Warfare II (2022)",
  "Call of Duty: Modern Warfare III (2023)",
  "Call of Duty: Vanguard",
  "Call of Duty: Warzone",
  "Call of Duty: Warzone 2.0",
  "Call of Duty: World at War",
  "Call of Duty: WWII",
].sort((a, b) => a.localeCompare(b));

interface SuggestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "game" | "cheat";
  onSubmit: (suggestion: string, game?: string, requestGameAddition?: boolean) => Promise<void>;
  games?: string[];
}

export function SuggestDialog({ open, onOpenChange, type, onSubmit, games }: SuggestDialogProps) {
  const [suggestion, setSuggestion] = useState("");
  const [selectedGame, setSelectedGame] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingGame, setIsCheckingGame] = useState(false);
  const [gameExistsInDb, setGameExistsInDb] = useState<boolean | null>(null);
  const [requestGameAddition, setRequestGameAddition] = useState(false);

  // Check if game exists in database when selected (for cheat suggestions)
  useEffect(() => {
    if (type === "cheat" && selectedGame) {
      checkGameExists(selectedGame);
    } else {
      setGameExistsInDb(null);
      setRequestGameAddition(false);
    }
  }, [selectedGame, type]);

  const checkGameExists = async (gameTitle: string) => {
    setIsCheckingGame(true);
    try {
      const response = await fetch(`/api/games/check?title=${encodeURIComponent(gameTitle)}`);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error("Error checking game:", errorText || 'Failed to check game');
        setGameExistsInDb(null);
        return;
      }
      
      const data = await response.json();
      setGameExistsInDb(data.exists);
      if (data.exists) {
        setRequestGameAddition(false);
      }
    } catch (error) {
      console.error("Error checking game:", error);
      setGameExistsInDb(null);
    } finally {
      setIsCheckingGame(false);
    }
  };

  const handleSubmit = async () => {
    if (!suggestion.trim()) {
      toast.error("Please enter a suggestion");
      return;
    }

    if (type === "cheat" && !selectedGame) {
      toast.error("Please select a game");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(
        suggestion, 
        type === "cheat" ? selectedGame : undefined,
        type === "cheat" && !gameExistsInDb ? requestGameAddition : undefined
      );
      setSuggestion("");
      setSelectedGame("");
      setRequestGameAddition(false);
      setGameExistsInDb(null);
      onOpenChange(false);
      toast.success("Suggestion sent successfully!");
    } catch (error) {
      console.error("Error submitting suggestion:", error);
      toast.error("Error sending suggestion");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setSuggestion("");
      setSelectedGame("");
      setRequestGameAddition(false);
      setGameExistsInDb(null);
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>
            Suggest a {type === "game" ? "game" : "cheat"}
          </DialogTitle>
          <DialogDescription>
            Share your suggestion with us. We will review your request and add it if it meets our criteria.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {type === "cheat" && (
            <div className="grid gap-2">
              <Label htmlFor="game">Game</Label>
              <Select value={selectedGame} onValueChange={setSelectedGame} disabled={isSubmitting || isCheckingGame}>
                <SelectTrigger id="game" className="w-full">
                  <SelectValue placeholder="Select a Call of Duty game..." />
                </SelectTrigger>
                <SelectContent className="max-h-[400px] overflow-y-auto">
                  {ALL_CALL_OF_DUTY_GAMES.map((game) => (
                    <SelectItem key={game} value={game}>
                      {game}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isCheckingGame && (
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Checking if game exists...
                </p>
              )}
              {!isCheckingGame && gameExistsInDb === false && (
                <div className="grid gap-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="request-game"
                      checked={requestGameAddition}
                      onCheckedChange={(checked) => setRequestGameAddition(checked === true)}
                      disabled={isSubmitting}
                    />
                    <Label
                      htmlFor="request-game"
                      className="text-sm font-normal cursor-pointer"
                    >
                      Request game addition
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    This game is not in our database. Check this box to also request adding it.
                  </p>
                </div>
              )}
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="suggestion">
              Your {type === "game" ? "game" : "cheat"} suggestion
            </Label>
            <Textarea
              id="suggestion"
              value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
              placeholder={
                type === "game"
                  ? "Ex: Call of Duty: Modern Warfare 4"
                  : "Ex: A new cheat for Call of Duty: Black Ops with features..."
              }
              rows={5}
              disabled={isSubmitting}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={handleClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!suggestion.trim() || (type === "cheat" && !selectedGame) || isSubmitting || isCheckingGame}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              "Send"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

