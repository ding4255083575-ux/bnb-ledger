import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { useOpeningBalances, useCreateOpeningBalance, useUpdateOpeningBalance } from "@/hooks/use-opening-balances";
import { insertOpeningBalanceSchema, type InsertOpeningBalance, CURRENCIES, PAYMENT_METHODS } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form, FormControl, FormField, FormItem, FormLabel, FormMessage,
} from "@/components/ui/form";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Plus, Edit2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "@/lib/i18n";

export default function Balances() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const { data: balances, isLoading } = useOpeningBalances();
  const { isAdmin, language } = useAuth();
  const t = useTranslation(language);

  const handleEdit = (id: number) => {
    setEditingId(id);
    setIsDialogOpen(true);
  };

  const handleClose = () => {
    setIsDialogOpen(false);
    setEditingId(null);
  };

  const editingData = balances?.find(b => b.id === editingId);

  return (
    <Layout>
      <PageHeader title={t("balances.title")}>
        {isAdmin && (
          <Dialog open={isDialogOpen} onOpenChange={(open) => !open && handleClose()}>
            <DialogTrigger asChild>
              <Button onClick={() => setIsDialogOpen(true)} data-testid="button-add-balance">
                <Plus className="mr-2 h-4 w-4" /> {t("balances.addNew")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>{editingId ? t("balances.edit") : t("balances.addNew")}</DialogTitle>
              </DialogHeader>
              <BalanceForm onSuccess={handleClose} defaultValues={editingData} id={editingId} t={t} />
            </DialogContent>
          </Dialog>
        )}
      </PageHeader>

      <div className="bg-white dark:bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/30 hover:bg-secondary/30">
              <TableHead>{t("balances.asOfDate")}</TableHead>
              <TableHead>{t("balances.paymentMethod")}</TableHead>
              <TableHead>{t("balances.currency")}</TableHead>
              <TableHead>{t("balances.amount")}</TableHead>
              {isAdmin && <TableHead className="text-right">{t("balances.actions")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={5}>{t("common.loading")}</TableCell></TableRow>
            ) : balances?.length === 0 ? (
              <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">{t("balances.noData")}</TableCell></TableRow>
            ) : (
              balances?.map((bal) => (
                <TableRow key={bal.id} data-testid={`row-balance-${bal.id}`}>
                  <TableCell>{format(new Date(bal.asOfDate), 'MMM d, yyyy')}</TableCell>
                  <TableCell>{bal.paymentMethod}</TableCell>
                  <TableCell>{bal.currency}</TableCell>
                  <TableCell className="font-semibold">{Number(bal.amount).toLocaleString()}</TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(bal.id)} data-testid={`button-edit-balance-${bal.id}`}>
                        <Edit2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </Layout>
  );
}

function BalanceForm({ onSuccess, defaultValues, id, t }: { onSuccess: () => void; defaultValues?: any; id: number | null; t: (key: string) => string }) {
  const { toast } = useToast();
  const createMutation = useCreateOpeningBalance();
  const updateMutation = useUpdateOpeningBalance();

  const form = useForm<InsertOpeningBalance>({
    resolver: zodResolver(insertOpeningBalanceSchema),
    defaultValues: defaultValues || {
      asOfDate: format(new Date(), 'yyyy-MM-dd'),
      amount: "0",
    },
  });

  const onSubmit = async (data: InsertOpeningBalance) => {
    try {
      if (id) {
        await updateMutation.mutateAsync({ id, ...data });
      } else {
        await createMutation.mutateAsync(data);
      }
      toast({ title: t("common.success") });
      onSuccess();
    } catch {
      toast({ title: t("common.error"), variant: "destructive" });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="asOfDate" render={({ field }) => (
          <FormItem><FormLabel>{t("balances.asOfDate")}</FormLabel><FormControl><Input type="date" {...field} data-testid="input-balance-date" /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="paymentMethod" render={({ field }) => (
            <FormItem><FormLabel>{t("balances.paymentMethod")}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger data-testid="select-balance-method"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="currency" render={({ field }) => (
            <FormItem><FormLabel>{t("balances.currency")}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger data-testid="select-balance-currency"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="amount" render={({ field }) => (
          <FormItem><FormLabel>{t("balances.amount")}</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-balance-amount" /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" className="w-full" disabled={isPending} data-testid="button-save-balance">
          {isPending ? t("common.loading") : t("balances.save")}
        </Button>
      </form>
    </Form>
  );
}
