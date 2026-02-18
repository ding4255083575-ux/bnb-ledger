import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, KeyRound, UserCheck, UserX } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "@/lib/i18n";

interface UserRow {
  id: number;
  username: string;
  role: string;
  isActive: boolean;
  language: string;
  createdAt: string | null;
}

export default function UsersPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [resetPassId, setResetPassId] = useState<number | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const { language } = useAuth();
  const t = useTranslation(language);
  const { toast } = useToast();

  const { data: users, isLoading } = useQuery<UserRow[]>({
    queryKey: ["/api/users"],
  });

  const createMutation = useMutation({
    mutationFn: async (data: { username: string; password: string; role: string; language: string }) => {
      const res = await apiRequest("POST", "/api/users", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setIsDialogOpen(false);
      toast({ title: t("common.success") });
    },
    onError: () => {
      toast({ title: t("common.error"), variant: "destructive" });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const res = await apiRequest("PUT", `/api/users/${id}`, { isActive });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      toast({ title: t("common.success") });
    },
  });

  const resetMutation = useMutation({
    mutationFn: async ({ id, password }: { id: number; password: string }) => {
      const res = await apiRequest("PUT", `/api/users/${id}`, { password });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setResetPassId(null);
      setNewPassword("");
      toast({ title: t("common.success") });
    },
  });

  return (
    <Layout>
      <PageHeader title={t("users.title")}>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-user">
              <Plus className="mr-2 h-4 w-4" /> {t("users.addNew")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{t("users.addNew")}</DialogTitle></DialogHeader>
            <CreateUserForm
              t={t}
              onSubmit={(data) => createMutation.mutate(data)}
              isPending={createMutation.isPending}
            />
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="bg-white dark:bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/30 hover:bg-secondary/30">
              <TableHead>{t("users.username")}</TableHead>
              <TableHead>{t("users.role")}</TableHead>
              <TableHead>{t("users.status")}</TableHead>
              <TableHead>{t("users.language")}</TableHead>
              <TableHead className="text-right">{t("users.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5}>{t("common.loading")}</TableCell></TableRow>
            ) : users?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">{t("users.noData")}</TableCell></TableRow>
            ) : (
              users?.map((u) => (
                <TableRow key={u.id} data-testid={`row-user-${u.id}`}>
                  <TableCell className="font-medium">{u.username}</TableCell>
                  <TableCell>
                    <Badge variant={u.role === "ADMIN" ? "default" : "secondary"} className="no-default-active-elevate">
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={u.isActive ? "outline" : "destructive"} className="no-default-active-elevate">
                      {u.isActive ? t("users.active") : t("users.inactive")}
                    </Badge>
                  </TableCell>
                  <TableCell>{u.language === "es" ? "Español" : "中文"}</TableCell>
                  <TableCell className="text-right flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => { setResetPassId(u.id); setNewPassword(""); }}
                      title={t("users.resetPassword")}
                      data-testid={`button-reset-pass-${u.id}`}
                    >
                      <KeyRound className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleMutation.mutate({ id: u.id, isActive: !u.isActive })}
                      title={u.isActive ? t("users.deactivate") : t("users.activate")}
                      data-testid={`button-toggle-${u.id}`}
                    >
                      {u.isActive ? <UserX className="h-4 w-4 text-destructive" /> : <UserCheck className="h-4 w-4 text-green-600" />}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!resetPassId} onOpenChange={(open) => !open && setResetPassId(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{t("users.resetPassword")}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>{t("users.password")}</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                data-testid="input-new-password"
              />
            </div>
            <Button
              className="w-full"
              disabled={newPassword.length < 4 || resetMutation.isPending}
              onClick={() => resetPassId && resetMutation.mutate({ id: resetPassId, password: newPassword })}
              data-testid="button-confirm-reset"
            >
              {resetMutation.isPending ? t("common.loading") : t("users.save")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function CreateUserForm({ t, onSubmit, isPending }: { t: (k: string) => string; onSubmit: (d: any) => void; isPending: boolean }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("STAFF");
  const [lang, setLang] = useState("es");

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>{t("users.username")}</Label>
        <Input value={username} onChange={(e) => setUsername(e.target.value)} data-testid="input-new-username" />
      </div>
      <div className="space-y-2">
        <Label>{t("users.password")}</Label>
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} data-testid="input-create-password" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("users.role")}</Label>
          <Select value={role} onValueChange={setRole}>
            <SelectTrigger data-testid="select-role"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="ADMIN">ADMIN</SelectItem>
              <SelectItem value="STAFF">STAFF</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>{t("users.language")}</Label>
          <Select value={lang} onValueChange={setLang}>
            <SelectTrigger data-testid="select-language"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="es">Español</SelectItem>
              <SelectItem value="zh">中文</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <Button
        className="w-full"
        disabled={!username || password.length < 4 || isPending}
        onClick={() => onSubmit({ username, password, role, language: lang })}
        data-testid="button-create-user"
      >
        {isPending ? t("common.loading") : t("users.save")}
      </Button>
    </div>
  );
}
