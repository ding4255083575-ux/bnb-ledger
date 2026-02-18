import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { format } from "date-fns";
import { Layout } from "@/components/layout";
import { PageHeader } from "@/components/page-header";
import { useRates, useCreateRate, useDeleteRate } from "@/hooks/use-rates";
import { insertExchangeRateSchema, type InsertExchangeRate } from "@shared/schema";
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
import { Plus, Trash2, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";
import { useTranslation } from "@/lib/i18n";

export default function Rates() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { data: rates, isLoading } = useRates();
  const deleteMutation = useDeleteRate();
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
      <PageHeader title={t("rates.title")}>
        {isAdmin && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-rate">
                <Plus className="mr-2 h-4 w-4" /> {t("rates.addNew")}
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px]">
              <DialogHeader><DialogTitle>{t("rates.addNew")}</DialogTitle></DialogHeader>
              <RateForm onSuccess={() => setIsDialogOpen(false)} t={t} />
            </DialogContent>
          </Dialog>
        )}
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-card rounded-xl border border-border shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/30">
                <TableHead>{t("rates.date")}</TableHead>
                <TableHead>{t("rates.rate")}</TableHead>
                {isAdmin && <TableHead className="text-right">{t("rates.actions")}</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={3}>{t("common.loading")}</TableCell></TableRow>
              ) : rates?.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">{t("rates.noData")}</TableCell></TableRow>
              ) : (
                rates?.map((rate) => (
                  <TableRow key={rate.id} data-testid={`row-rate-${rate.id}`}>
                    <TableCell className="font-medium">{format(new Date(rate.date), 'MMM d, yyyy')}</TableCell>
                    <TableCell className="font-mono text-primary">₡{rate.crcPerUsd}</TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(rate.id)} className="text-destructive" data-testid={`button-delete-rate-${rate.id}`}>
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

        <div className="bg-accent/10 dark:bg-accent/5 p-6 rounded-xl border border-accent/20">
          <div className="flex items-center gap-3 mb-4 text-accent-foreground">
            <TrendingUp className="w-6 h-6" />
            <h3 className="text-lg font-bold font-display">{t("rates.title")}</h3>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            {language === "zh" 
              ? "由于Rainier民宿接受美元和哥斯达黎加科朗支付，跟踪每日汇率可确保仪表盘正确计算\"美元等值\"总额。"
              : "Dado que Rainier BNB acepta pagos en USD y CRC, registrar el tipo de cambio diario asegura que el panel calcule correctamente el \"Equivalente USD\"."}
          </p>
        </div>
      </div>
    </Layout>
  );
}

function RateForm({ onSuccess, t }: { onSuccess: () => void; t: (key: string) => string }) {
  const { toast } = useToast();
  const createMutation = useCreateRate();
  
  const form = useForm<InsertExchangeRate>({
    resolver: zodResolver(insertExchangeRateSchema),
    defaultValues: {
      date: format(new Date(), 'yyyy-MM-dd'),
      crcPerUsd: "500",
    },
  });

  const onSubmit = async (data: InsertExchangeRate) => {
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
        <FormField control={form.control} name="date" render={({ field }) => (
          <FormItem><FormLabel>{t("rates.date")}</FormLabel><FormControl><Input type="date" {...field} data-testid="input-rate-date" /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="crcPerUsd" render={({ field }) => (
          <FormItem><FormLabel>{t("rates.rate")}</FormLabel><FormControl><Input type="number" step="0.01" {...field} data-testid="input-rate-value" /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-save-rate">
          {createMutation.isPending ? t("common.loading") : t("rates.save")}
        </Button>
      </form>
    </Form>
  );
}
