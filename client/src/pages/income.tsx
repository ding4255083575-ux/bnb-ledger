import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { useIncome, useCreateIncome, useDeleteIncome } from "@/hooks/use-income";
import { insertIncomeSchema, type InsertIncome, CHANNELS, CURRENCIES, PAYMENT_METHODS } from "@shared/schema";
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
import { Plus, Trash2, FileDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "@/lib/i18n";

export default function Income() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { data: income, isLoading } = useIncome();
  const deleteMutation = useDeleteIncome();
  const { toast } = useToast();
  const { isAdmin, language } = useAuth();
  const t = useTranslation(language);

  const handleDelete = async (id: number) => {
    if (confirm(t("common.confirm"))) {
      await deleteMutation.mutateAsync(id);
      toast({ title: t("common.success") });
    }
  };

  const exportCSV = () => {
    if (!income) return;
    const headers = [t("income.date"), t("income.room"), t("income.channel"), t("income.nights"), t("income.amount"), t("income.currency"), t("income.paymentMethod"), t("income.note")];
    const rows = income.map(row => [row.date, row.roomNumber, row.channel, row.nights, row.amount, row.currency, row.paymentMethod, row.note || ""]);
    const csvContent = "data:text/csv;charset=utf-8," + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csvContent));
    link.setAttribute("download", "rainier_bnb_income.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Layout>
      <PageHeader title={t("income.title")}>
        <Button variant="outline" onClick={exportCSV} disabled={!income?.length} data-testid="button-export-csv">
          <FileDown className="mr-2 h-4 w-4" /> CSV
        </Button>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-income">
              <Plus className="mr-2 h-4 w-4" /> {t("income.addNew")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader><DialogTitle>{t("income.addNew")}</DialogTitle></DialogHeader>
            <IncomeForm onSuccess={() => setIsDialogOpen(false)} t={t} />
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="bg-white dark:bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/30 hover:bg-secondary/30">
              <TableHead>{t("income.date")}</TableHead>
              <TableHead>{t("income.room")}</TableHead>
              <TableHead>{t("income.channel")}</TableHead>
              <TableHead>{t("income.nights")}</TableHead>
              <TableHead>{t("income.amount")}</TableHead>
              <TableHead>{t("income.paymentMethod")}</TableHead>
              <TableHead>{t("income.note")}</TableHead>
              {isAdmin && <TableHead className="text-right">{t("income.actions")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [1,2,3,4,5].map(i => (
                <TableRow key={i}><TableCell colSpan={8}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
              ))
            ) : income?.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center h-32 text-muted-foreground">{t("income.noData")}</TableCell></TableRow>
            ) : (
              income?.map((item) => (
                <TableRow key={item.id} className="group" data-testid={`row-income-${item.id}`}>
                  <TableCell className="font-medium">{format(new Date(item.date), 'MMM d, yyyy')}</TableCell>
                  <TableCell>{item.roomNumber}</TableCell>
                  <TableCell>
                    <span className="px-2 py-1 rounded-full text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium border border-blue-100 dark:border-blue-800">
                      {item.channel}
                    </span>
                  </TableCell>
                  <TableCell>{item.nights}</TableCell>
                  <TableCell className="font-semibold text-primary">
                    {item.currency === 'USD' ? '$' : '₡'}{Number(item.amount).toLocaleString()}
                  </TableCell>
                  <TableCell>{item.paymentMethod}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground">{item.note}</TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)} className="invisible group-hover:visible text-destructive" data-testid={`button-delete-income-${item.id}`}>
                        <Trash2 className="h-4 w-4" />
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

function IncomeForm({ onSuccess, t }: { onSuccess: () => void; t: (key: string) => string }) {
  const { toast } = useToast();
  const createMutation = useCreateIncome();
  
  const form = useForm<InsertIncome>({
    resolver: zodResolver(insertIncomeSchema),
    defaultValues: {
      date: format(new Date(), 'yyyy-MM-dd'),
      roomNumber: "",
      nights: 1,
      amount: "0",
      note: "",
    },
  });

  const onSubmit = async (data: InsertIncome) => {
    try {
      await createMutation.mutateAsync(data);
      toast({ title: t("common.success") });
      onSuccess();
    } catch {
      toast({ title: t("common.error"), variant: "destructive" });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="date" render={({ field }) => (
            <FormItem><FormLabel>{t("income.date")}</FormLabel><FormControl><Input type="date" {...field} data-testid="input-income-date" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="roomNumber" render={({ field }) => (
            <FormItem><FormLabel>{t("income.room")}</FormLabel><FormControl><Input placeholder="101" {...field} data-testid="input-income-room" /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="channel" render={({ field }) => (
            <FormItem><FormLabel>{t("income.channel")}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger data-testid="select-income-channel"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{CHANNELS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="nights" render={({ field }) => (
            <FormItem><FormLabel>{t("income.nights")}</FormLabel><FormControl><Input type="number" min={1} {...field} onChange={e => field.onChange(parseInt(e.target.value))} data-testid="input-income-nights" /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="amount" render={({ field }) => (
            <FormItem><FormLabel>{t("income.amount")}</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-income-amount" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="currency" render={({ field }) => (
            <FormItem><FormLabel>{t("income.currency")}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger data-testid="select-income-currency"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="paymentMethod" render={({ field }) => (
          <FormItem><FormLabel>{t("income.paymentMethod")}</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger data-testid="select-income-method"><SelectValue /></SelectTrigger></FormControl>
              <SelectContent>{PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="note" render={({ field }) => (
          <FormItem><FormLabel>{t("income.note")}</FormLabel><FormControl><Input {...field} value={field.value || ''} data-testid="input-income-note" /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="pt-2 flex justify-end gap-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-income">
            {createMutation.isPending ? t("common.loading") : t("income.save")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
