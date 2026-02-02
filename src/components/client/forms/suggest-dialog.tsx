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
import { useTranslations } from "@/hooks/use-translations";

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
  /** Appelé à chaque clic sur un bouton ou select dans le dialog (ex: son de clic) */
  onPlayClick?: () => void;
}

export function SuggestDialog({ open, onOpenChange, type, onSubmit, games, onPlayClick }: SuggestDialogProps) {
  const t = useTranslations("cheats.suggestDialog");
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
        setGameExistsInDb(null);
        return;
      }
      
      const data = await response.json();
      setGameExistsInDb(data.exists);
      if (data.exists) {
        setRequestGameAddition(false);
      }
    } catch (error) {
      setGameExistsInDb(null);
    } finally {
      setIsCheckingGame(false);
    }
  };

  const handleSubmit = async () => {
    if (!suggestion.trim()) {
      toast.error(t("errorEnterSuggestion"));
      return;
    }

    if (type === "cheat" && !selectedGame) {
      toast.error(t("errorSelectGame"));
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
      toast.success(t("success"));
    } catch (error) {
      toast.error(t("error"));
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
            {type === "game" ? t("titleGame") : t("titleCheat")}
          </DialogTitle>
          <DialogDescription>
            {t("description")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          {type === "cheat" && (
            <div className="grid gap-2">
              <Label htmlFor="game">{t("gameLabel")}</Label>
              <Select
                value={selectedGame}
                onValueChange={(v) => {
                  onPlayClick?.();
                  setSelectedGame(v);
                }}
                disabled={isSubmitting || isCheckingGame}
              >
                <SelectTrigger id="game" className="w-full">
                  <SelectValue placeholder={t("gamePlaceholder")} />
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
                  {t("checkingGame")}
                </p>
              )}
              {!isCheckingGame && gameExistsInDb === false && (
                <div className="grid gap-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="request-game"
                      checked={requestGameAddition}
                      onCheckedChange={(checked) => {
                        onPlayClick?.();
                        setRequestGameAddition(checked === true);
                      }}
                      disabled={isSubmitting}
                    />
                    <Label
                      htmlFor="request-game"
                      className="text-sm font-normal cursor-pointer"
                    >
                      {t("requestGameAddition")}
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("requestGameAdditionDescription")}
                  </p>
                </div>
              )}
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="suggestion">
              {type === "game" ? t("suggestionLabelGame") : t("suggestionLabelCheat")}
            </Label>
            <Textarea
              id="suggestion"
              value={suggestion}
              onChange={(e) => setSuggestion(e.target.value)}
              placeholder={
                type === "game"
                  ? t("gamePlaceholderText")
                  : t("cheatPlaceholderText")
              }
              rows={5}
              disabled={isSubmitting}
            />
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="ghost"
            onClick={() => {
              onPlayClick?.();
              handleClose();
            }}
            disabled={isSubmitting}
          >
            {t("cancel")}
          </Button>
          <Button
            onClick={() => {
              onPlayClick?.();
              handleSubmit();
            }}
            disabled={!suggestion.trim() || (type === "cheat" && !selectedGame) || isSubmitting || isCheckingGame}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {t("sending")}
              </>
            ) : (
              t("send")
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

