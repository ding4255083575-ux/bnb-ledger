import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { useExpenses, useCreateExpense, useDeleteExpense } from "@/hooks/use-expenses";
import { insertExpenseSchema, type InsertExpense, CATEGORIES, CURRENCIES, PAYMENT_METHODS } from "@shared/schema";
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
import { Plus, Trash2, Receipt, Image as ImageIcon } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "@/lib/i18n";

export default function Expenses() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const { data: expenses, isLoading } = useExpenses();
  const deleteMutation = useDeleteExpense();
  const { toast } = useToast();
  const { isAdmin, language } = useAuth();
  const t = useTranslation(language);

  const handleDelete = async (id: number) => {
    if (confirm(t("common.confirm"))) {
      await deleteMutation.mutateAsync(id);
      toast({ title: t("common.success") });
    }
  };

  return (
    <Layout>
      <PageHeader title={t("expenses.title")}>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-expense">
              <Plus className="mr-2 h-4 w-4" /> {t("expenses.addNew")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader><DialogTitle>{t("expenses.addNew")}</DialogTitle></DialogHeader>
            <ExpenseForm onSuccess={() => setIsDialogOpen(false)} t={t} />
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="bg-white dark:bg-card rounded-xl border border-border shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/30 hover:bg-secondary/30">
              <TableHead>{t("expenses.date")}</TableHead>
              <TableHead>{t("expenses.category")}</TableHead>
              <TableHead>{t("expenses.vendor")}</TableHead>
              <TableHead>{t("expenses.description")}</TableHead>
              <TableHead>{t("expenses.amount")}</TableHead>
              <TableHead>{t("expenses.paymentMethod")}</TableHead>
              <TableHead className="text-center">{t("expenses.receipt")}</TableHead>
              {isAdmin && <TableHead className="text-right">{t("expenses.actions")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [1,2,3,4,5].map(i => (
                <TableRow key={i}><TableCell colSpan={8}><Skeleton className="h-8 w-full" /></TableCell></TableRow>
              ))
            ) : expenses?.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center h-32 text-muted-foreground">{t("expenses.noData")}</TableCell></TableRow>
            ) : (
              expenses?.map((item) => (
                <TableRow key={item.id} className="group" data-testid={`row-expense-${item.id}`}>
                  <TableCell className="font-medium">{format(new Date(item.date), 'MMM d, yyyy')}</TableCell>
                  <TableCell>
                    <span className="px-2 py-1 rounded-full text-xs bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-300 font-medium border border-orange-100 dark:border-orange-800">
                      {item.category}
                    </span>
                  </TableCell>
                  <TableCell>{item.vendor}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground">{item.description}</TableCell>
                  <TableCell className="font-semibold text-destructive">
                    {item.currency === 'USD' ? '$' : '₡'}{Number(item.amount).toLocaleString()}
                  </TableCell>
                  <TableCell>{item.paymentMethod}</TableCell>
                  <TableCell className="text-center">
                    {item.receiptImagePath ? (
                      <Button variant="ghost" size="icon" onClick={() => setSelectedReceipt(item.receiptImagePath)}>
                        <Receipt className="h-4 w-4 text-primary" />
                      </Button>
                    ) : (
                      <span className="text-muted-foreground/30">-</span>
                    )}
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)} className="invisible group-hover:visible text-destructive" data-testid={`button-delete-expense-${item.id}`}>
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

      <Dialog open={!!selectedReceipt} onOpenChange={(open) => !open && setSelectedReceipt(null)}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader><DialogTitle>{t("expenses.receipt")}</DialogTitle></DialogHeader>
          {selectedReceipt && (
            <div className="mt-4 rounded-lg overflow-hidden border border-border">
              <img src={selectedReceipt} alt="Receipt" className="w-full h-auto object-contain max-h-[70vh]" />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function ExpenseForm({ onSuccess, t }: { onSuccess: () => void; t: (key: string) => string }) {
  const { toast } = useToast();
  const createMutation = useCreateExpense();
  
  const form = useForm<InsertExpense>({
    resolver: zodResolver(insertExpenseSchema),
    defaultValues: {
      date: format(new Date(), 'yyyy-MM-dd'),
      vendor: "",
      description: "",
      amount: "0",
    },
  });

  const onSubmit = async (data: InsertExpense) => {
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
            <FormItem><FormLabel>{t("expenses.date")}</FormLabel><FormControl><Input type="date" {...field} data-testid="input-expense-date" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="category" render={({ field }) => (
            <FormItem><FormLabel>{t("expenses.category")}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger data-testid="select-expense-category"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="vendor" render={({ field }) => (
            <FormItem><FormLabel>{t("expenses.vendor")}</FormLabel><FormControl><Input {...field} data-testid="input-expense-vendor" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="description" render={({ field }) => (
            <FormItem><FormLabel>{t("expenses.description")}</FormLabel><FormControl><Input {...field} data-testid="input-expense-description" /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="amount" render={({ field }) => (
            <FormItem><FormLabel>{t("expenses.amount")}</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-expense-amount" /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="currency" render={({ field }) => (
            <FormItem><FormLabel>{t("expenses.currency")}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger data-testid="select-expense-currency"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="paymentMethod" render={({ field }) => (
          <FormItem><FormLabel>{t("expenses.paymentMethod")}</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger data-testid="select-expense-method"><SelectValue /></SelectTrigger></FormControl>
              <SelectContent>{PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select><FormMessage /></FormItem>
        )} />
        <div className="p-4 border border-dashed border-border rounded-lg bg-secondary/20 flex flex-col items-center justify-center text-center">
          <ImageIcon className="w-8 h-8 text-muted-foreground mb-2" />
          <p className="text-sm text-muted-foreground">{t("common.uploadFile")}</p>
        </div>
        <div className="pt-2 flex justify-end gap-2">
          <Button type="submit" disabled={createMutation.isPending} data-testid="button-save-expense">
            {createMutation.isPending ? t("common.loading") : t("expenses.save")}
          </Button>
        </div>
      </form>
    </Form>
  );
}
