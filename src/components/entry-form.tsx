
"use client";

import { useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Entry, EntryFormValues, PaymentStatus } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, PlusCircle, Trash2 } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ScrollArea } from '@/components/ui/scroll-area';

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
  timings: z.array(z.object({ value: z.string() })).min(1, { message: "At least one loading time is required." }),
});

type FormSchemaType = z.infer<typeof formSchema>;

const formatTimeToAMPM = (time: string): string => {
    if (!time) return '';
    const [hours, minutes] = time.split(':');
    let h = parseInt(hours, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12; // the hour '0' should be '12'
    return `${h}:${minutes} ${ampm}`;
};

const formatAMPMToTime = (ampmTime: string): string => {
    if (!ampmTime) return '';
    const match = ampmTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return '';

    let [, hours, minutes, period] = match;
    let h = parseInt(hours, 10);

    if (period.toUpperCase() === 'PM' && h < 12) {
        h += 12;
    } else if (period.toUpperCase() === 'AM' && h === 12) {
        h = 0;
    }

    const hh = h.toString().padStart(2, '0');
    const mm = minutes.padStart(2, '0');

    return `${hh}:${mm}`;
};


export default function EntryForm({ isOpen, setIsOpen, entry, onSubmit }: EntryFormProps) {
  const form = useForm<FormSchemaType>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      vendorName: '',
      date: new Date(),
      loadNumbers: 1,
      costPerLoad: 1000,
      paymentStatus: 'Unpaid',
      timings: [{ value: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "timings",
  });

  useEffect(() => {
    if (entry) {
      form.reset({
        ...entry,
        timings: entry.timings.split(',').map(t => ({ value: formatAMPMToTime(t.trim()) })),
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
        timings: [{ value: '' }],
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

  const handleFormSubmit = (data: FormSchemaType) => {
    const timingsString = data.timings.map(t => formatTimeToAMPM(t.value)).filter(Boolean).join(', ');
    onSubmit({
      ...data,
      timings: timingsString,
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{entry ? 'Edit Entry' : 'Add New Entry'}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-4">
            <ScrollArea className="h-[60vh] pr-6">
              <div className="space-y-4">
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

                <FormItem>
                  <FormLabel>Loading Times</FormLabel>
                  <div className="space-y-2">
                    {fields.map((field, index) => (
                      <FormField
                        key={field.id}
                        control={form.control}
                        name={`timings.${index}.value`}
                        render={({ field }) => (
                          <FormItem className="flex items-center space-x-2">
                            <FormControl>
                              <Input type="time" {...field} />
                            </FormControl>
                            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length <= 1}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </FormItem>
                        )}
                      />
                    ))}
                  </div>
                   <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => append({ value: "" })}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Add Time
                    </Button>
                  <FormMessage>{form.formState.errors.timings?.root?.message}</FormMessage>
                </FormItem>
                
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
              </div>
            </ScrollArea>
            <DialogFooter>
               <Button type="button" variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button type="submit" className="bg-accent text-accent-foreground hover:bg-accent/90">{entry ? 'Save Changes' : 'Create Entry'}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
