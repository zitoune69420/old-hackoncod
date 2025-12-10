"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { SmartPagination } from "@/components/ui/smart-pagination";
import { toast } from "sonner";
import { useTranslations } from "@/hooks/use-translations";

interface SecurityLog {
  id: number;
  action_type: string;
  action_id?: string | null;
  discord_id?: string | null;
  ip?: string | null;
  user_agent?: string | null;
  browser_id?: string | null;
  path?: string | null;
  referrer?: string | null;
  extra?: unknown;
  created_at: string;
}

interface AdminLogsClientProps {
  session: any;
  initialLogs: SecurityLog[];
  total: number;
}

export const AdminLogsClient: React.FC<AdminLogsClientProps> = ({ session, initialLogs, total: initialTotal }) => {
  const t = useTranslations("adminLogs");
  const [logs, setLogs] = useState<SecurityLog[]>(initialLogs);
  const [loading, setLoading] = useState(false);
  const [searchDiscordId, setSearchDiscordId] = useState("");
  const [searchAction, setSearchAction] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [total, setTotal] = useState(initialTotal);
  const pageSize = 20;

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set("page", String(currentPage));
      params.set("pageSize", String(pageSize));
      if (searchDiscordId) params.set("discord_id", searchDiscordId.trim());
      if (searchAction) params.set("action_type", searchAction.trim());
      
      const resp = await fetch(`/api/admin/logs?${params.toString()}`);
      if (!resp.ok) {
        const errorText = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${errorText.substring(0, 200)}`);
      }
      const data = await resp.json();
      const items: SecurityLog[] = Array.isArray(data?.logs) ? data.logs : [];
      setLogs(items);
      setTotal(typeof data?.total === "number" ? data.total : items.length);
    } catch (e: any) {
      console.error("Erreur fetchLogs:", e);
      toast.error(t("toasts.errorRetrievingLogs").replace("{{message}}", e.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentPage !== 1) {
      fetchLogs();
    }
  }, [currentPage]);

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  const handleSearch = () => {
    setCurrentPage(1);
    fetchLogs();
  };

  return (
      <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t("title")}</h1>
          <p className="text-sm text-muted-foreground">{t("description")}</p>
        </div>
        <div className="flex gap-2">
          <div className="w-56">
            <Label htmlFor="discord_id">{t("discordId")}</Label>
            <Input 
              id="discord_id" 
              placeholder={t("discordIdPlaceholder")} 
              value={searchDiscordId} 
              onChange={(e) => setSearchDiscordId(e.target.value)} 
            />
          </div>
          <div className="w-48">
            <Label htmlFor="action_type">{t("action")}</Label>
            <Input 
              id="action_type" 
              placeholder={t("actionPlaceholder")} 
              value={searchAction} 
              onChange={(e) => setSearchAction(e.target.value)} 
            />
          </div>
          <div className="self-end pb-0.5">
            <Button onClick={handleSearch} disabled={loading}>
              {t("filter")}
            </Button>
          </div>
        </div>
      </div>

      <Card className="bg-neutral-100 border-neutral-200 dark:bg-neutral-900 dark:border-neutral-800/50">
        <CardHeader>
          <CardTitle>{t("listOfLogs")}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">{t("loading")}</div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("tableHeaders.dateOfCreation")}</TableHead>
                    <TableHead>{t("tableHeaders.action")}</TableHead>
                    <TableHead>{t("tableHeaders.discord")}</TableHead>
                    <TableHead>{t("tableHeaders.ip")}</TableHead>
                    <TableHead>{t("tableHeaders.browserId")}</TableHead>
                    <TableHead>{t("tableHeaders.path")}</TableHead>
                    <TableHead>{t("tableHeaders.userAgent")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={`${log.id}-${log.created_at}`} className="hover:bg-neutral-200 dark:hover:bg-neutral-900/50">
                      <TableCell className="whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString("en-US")}
                      </TableCell>
                      <TableCell>{log.action_type}</TableCell>
                      <TableCell className="font-mono text-xs">{log.discord_id || "-"}</TableCell>
                      <TableCell className="font-mono text-xs">{log.ip || "-"}</TableCell>
                      <TableCell className="font-mono text-xs">{log.browser_id || "-"}</TableCell>
                      <TableCell className="truncate max-w-[220px]" title={log.path || undefined}>
                        {log.path || "-"}
                      </TableCell>
                      <TableCell className="truncate max-w-[260px]" title={log.user_agent || undefined}>
                        {log.user_agent || "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <SmartPagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
