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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Edit2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Settings() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  const { data: balances, isLoading } = useOpeningBalances();

  const handleEdit = (id: number) => {
    setEditingId(id);
    setIsDialogOpen(true);
  };

  const handleClose = () => {
    setIsDialogOpen(false);
    setEditingId(null);
  };

  // Helper to find existing data for edit form
  const editingData = balances?.find(b => b.id === editingId);

  return (
    <Layout>
      <PageHeader title="Settings" description="Configure initial states and balances">
        <Dialog open={isDialogOpen} onOpenChange={(open) => !open && handleClose()}>
          <DialogTrigger asChild>
            <Button onClick={() => setIsDialogOpen(true)} className="bg-primary hover:bg-primary/90 text-white">
              <Plus className="mr-2 h-4 w-4" /> Add Balance
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Opening Balance" : "Set Opening Balance"}</DialogTitle>
            </DialogHeader>
            <BalanceForm 
              onSuccess={handleClose} 
              defaultValues={editingData}
              id={editingId}
            />
          </DialogContent>
        </Dialog>
      </PageHeader>

      <div className="space-y-8">
        <section>
          <h2 className="text-xl font-display font-semibold mb-4">Opening Balances</h2>
          <div className="bg-white rounded-xl border border-border shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/30">
                  <TableHead>As Of Date</TableHead>
                  <TableHead>Payment Method</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5}>Loading...</TableCell></TableRow>
                ) : balances?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center py-8">No opening balances set.</TableCell></TableRow>
                ) : (
                  balances?.map((bal) => (
                    <TableRow key={bal.id}>
                      <TableCell>{format(new Date(bal.asOfDate), 'MMM d, yyyy')}</TableCell>
                      <TableCell>{bal.paymentMethod}</TableCell>
                      <TableCell>{bal.currency}</TableCell>
                      <TableCell className="font-semibold">{Number(bal.amount).toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(bal.id)}>
                          <Edit2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </section>
      </div>
    </Layout>
  );
}

function BalanceForm({ onSuccess, defaultValues, id }: { onSuccess: () => void, defaultValues?: any, id: number | null }) {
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
        toast({ title: "Updated", description: "Balance updated successfully" });
      } else {
        await createMutation.mutateAsync(data);
        toast({ title: "Created", description: "Opening balance set" });
      }
      onSuccess();
    } catch (error) {
      toast({ title: "Error", description: "Failed to save balance", variant: "destructive" });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="asOfDate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>As Of Date</FormLabel>
              <FormControl>
                <Input type="date" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="grid grid-cols-2 gap-4">
           <FormField
            control={form.control}
            name="paymentMethod"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Method</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Method" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {PAYMENT_METHODS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="currency"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Currency</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Currency" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {CURRENCIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="amount"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Amount</FormLabel>
              <FormControl>
                <Input type="number" step="0.01" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? "Saving..." : "Save Balance"}
        </Button>
      </form>
    </Form>
  );
}
