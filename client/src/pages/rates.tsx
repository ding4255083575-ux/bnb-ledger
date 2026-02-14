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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Plus, Trash2, TrendingUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Rates() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { data: rates, isLoading } = useRates();
  const deleteMutation = useDeleteRate();
  const { toast } = useToast();

  const handleDelete = async (id: number) => {
    if (confirm("Delete this exchange rate?")) {
      await deleteMutation.mutateAsync(id);
      toast({ title: "Deleted", description: "Rate removed." });
    }
  };

  return (
    <Layout>
      <PageHeader title="Exchange Rates" description="Manage CRC/USD conversion rates">
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90 text-white shadow-lg shadow-primary/20">
              <Plus className="mr-2 h-4 w-4" /> Add Rate
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>Add Daily Exchange Rate</DialogTitle>
            </DialogHeader>
            <RateForm onSuccess={() => setIsDialogOpen(false)} />
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/30">
                <TableHead>Date</TableHead>
                <TableHead>CRC per USD</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={3}>Loading...</TableCell></TableRow>
              ) : rates?.length === 0 ? (
                <TableRow><TableCell colSpan={3} className="text-center py-8">No rates recorded yet.</TableCell></TableRow>
              ) : (
                rates?.map((rate) => (
                  <TableRow key={rate.id}>
                    <TableCell className="font-medium">{format(new Date(rate.date), 'MMM d, yyyy')}</TableCell>
                    <TableCell className="font-mono text-primary">₡{rate.crcPerUsd}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(rate.id)} className="text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        <div className="bg-accent/10 p-6 rounded-xl border border-accent/20">
          <div className="flex items-center gap-3 mb-4 text-accent-foreground">
            <TrendingUp className="w-6 h-6" />
            <h3 className="text-lg font-bold font-display">Why track rates?</h3>
          </div>
          <p className="text-muted-foreground leading-relaxed">
            Since Rainier BNB accepts payments in both USD and CRC, tracking the daily exchange rate ensures your
            dashboard calculates the total "USD Equivalent" correctly.
          </p>
          <p className="mt-4 text-muted-foreground leading-relaxed">
            The dashboard uses the rate recorded for the specific transaction date. If no rate exists for that date,
            it falls back to the most recent rate available.
          </p>
        </div>
      </div>
    </Layout>
  );
}

function RateForm({ onSuccess }: { onSuccess: () => void }) {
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
      toast({ title: "Success", description: "Exchange rate saved" });
      onSuccess();
    } catch (error) {
      toast({ title: "Error", description: "Failed to save rate", variant: "destructive" });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="date"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="crcPerUsd"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Exchange Rate (CRC per 1 USD)</FormLabel>
              <FormControl>
                <Input type="number" step="0.01" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full" disabled={createMutation.isPending}>
          {createMutation.isPending ? "Saving..." : "Save Rate"}
        </Button>
      </form>
    </Form>
  );
}
