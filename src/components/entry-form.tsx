"use client";

import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Entry, EntryFormValues, PaymentStatus } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';

interface EntryFormProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  entry: Entry | null;
  onSubmit: (data: EntryFormValues) => void;
}

const formSchema = z.object({
  vendorName: z.string().min(2, { message: "Vendor name must be at least 2 characters." }),
  date: z.date({ required_error: "A date is required." }),
  loadNumbers: z.coerce.number().min(0.1, { message: "Load number must be positive." }),
  costPerLoad: z.coerce.number().min(1, { message: "Cost must be a positive number." }),
  paymentStatus: z.enum(["Paid", "Unpaid", "Partially Paid"]),
  paymentReceivedDate: z.date().optional(),
  amountReceived: z.coerce.number().optional(),
  timings: z.string().min(1, { message: "Loading times are required." }),
});

export default function EntryForm({ isOpen, setIsOpen, entry, onSubmit }: EntryFormProps) {
  const form = useForm<EntryFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      vendorName: '',
      date: new Date(),
      loadNumbers: 1,
      costPerLoad: 1000,
      paymentStatus: 'Unpaid',
      timings: '',
    },
  });

  useEffect(() => {
    if (entry) {
      form.reset({
        ...entry,
        paymentReceivedDate: entry.paymentReceivedDate || undefined,
        amountReceived: entry.amountReceived || undefined,
      });
    } else {
      form.reset({
        vendorName: '',
        date: new Date(),
        loadNumbers: 1,
        costPerLoad: 1000,
        paymentStatus: 'Unpaid',
        paymentReceivedDate: undefined,
        amountReceived: undefined,
        timings: '',
      });
    }
  }, [entry, isOpen, form]);

  const watchLoadNumbers = form.watch("loadNumbers");
  const watchCostPerLoad = form.watch("costPerLoad");
  const watchPaymentStatus = form.watch("paymentStatus");

  const totalCost = useMemo(() => {
    const loads = Number(watchLoadNumbers) || 0;
    const cost = Number(watchCostPerLoad) || 0;
    return loads * cost;
  }, [watchLoadNumbers, watchCostPerLoad]);

  const showPaymentFields = watchPaymentStatus === 'Paid' || watchPaymentStatus === 'Partially Paid';

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{entry ? 'Edit Entry' : 'Add New Entry'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField control={form.control} name="vendorName" render={({ field }) => (
              <FormItem>
                <FormLabel>Vendor Name</FormLabel>
                <FormControl><Input placeholder="e.g., Anand Water Supply" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            
            <FormField control={form.control} name="date" render={({ field }) => (
              <FormItem className="flex flex-col">
                <FormLabel>Date</FormLabel>
                <Popover>
                  <PopoverTrigger asChild>
                    <FormControl>
                      <Button variant={"outline"} className={cn("w-[240px] pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                        <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                      </Button>
                    </FormControl>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={field.value} onSelect={field.onChange} disabled={(date) => date > new Date() || date < new Date("1900-01-01")} initialFocus />
                  </PopoverContent>
                </Popover>
                <FormMessage />
              </FormItem>
            )} />

            <div className="grid grid-cols-2 gap-4">
              <FormField control={form.control} name="loadNumbers" render={({ field }) => (
                <FormItem>
                  <FormLabel>Load No.</FormLabel>
                  <FormControl><Input type="number" step="0.1" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
              <FormField control={form.control} name="costPerLoad" render={({ field }) => (
                <FormItem>
                  <FormLabel>Per Load Cost</FormLabel>
                  <FormControl><Input type="number" {...field} /></FormControl>
                  <FormMessage />
                </FormItem>
              )} />
            </div>

            <div>
                <p className="text-sm font-medium">Total Cost: <span className="text-primary">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(totalCost)}</span></p>
            </div>

            <FormField control={form.control} name="timings" render={({ field }) => (
              <FormItem>
                <FormLabel>Loading Time</FormLabel>
                <FormControl><Textarea placeholder="e.g., 7:38 AM, 12:17 PM, 2:11 PM" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            
            <FormField control={form.control} name="paymentStatus" render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel>Payment Status</FormLabel>
                <FormControl>
                  <RadioGroup onValueChange={field.onChange} defaultValue={field.value} className="flex space-x-4">
                    {(["Unpaid", "Partially Paid", "Paid"] as PaymentStatus[]).map(status => (
                      <FormItem key={status} className="flex items-center space-x-2 space-y-0">
                        <FormControl><RadioGroupItem value={status} /></FormControl>
                        <FormLabel className="font-normal">{status}</FormLabel>
                      </FormItem>
                    ))}
                  </RadioGroup>
                </FormControl>
                <FormMessage />
              </FormItem>
            )} />

            {showPaymentFields && (
              <div className="grid grid-cols-2 gap-4">
                <FormField control={form.control} name="amountReceived" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount Rec.</FormLabel>
                    <FormControl><Input type="number" {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="paymentReceivedDate" render={({ field }) => (
                  <FormItem className="flex flex-col">
                    <FormLabel>Payment Recd. Date</FormLabel>
                    <Popover>
                      <PopoverTrigger asChild>
                        <FormControl>
                          <Button variant={"outline"} className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}>
                            {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                          </Button>
                        </FormControl>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus />
                      </PopoverContent>
                    </Popover>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>
            )}

            <DialogFooter>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90">{entry ? 'Save Changes' : 'Create Entry'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
