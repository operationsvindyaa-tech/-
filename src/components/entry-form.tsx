
"use client";

import { useEffect, useMemo } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import type { Entry, EntryFormValues, PaymentStatus, Vendor } from '@/lib/types';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface EntryFormProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  entry: Entry | null;
  onSubmit: (data: EntryFormValues) => void;
  vendors: Vendor[];
}

const timeEntrySchema = z.object({
  hour: z.string().min(1, { message: "Hour is required." }),
  minute: z.string().min(1, { message: "Minute is required." }),
  period: z.enum(["AM", "PM"]),
});

const formSchema = z.object({
  vendorName: z.string().min(2, { message: "Vendor name must be at least 2 characters." }),
  date: z.date({ required_error: "A date is required." }),
  loadNumbers: z.coerce.number().min(0.1, { message: "Load number must be positive." }),
  costPerLoad: z.coerce.number().min(1, { message: "Cost must be a positive number." }),
  paymentStatus: z.enum(["Paid", "Unpaid", "Partially Paid"]),
  paymentReceivedDate: z.date().optional(),
  amountReceived: z.coerce.number().optional(),
  timings: z.array(timeEntrySchema).min(1, { message: "At least one loading time is required." }),
  vehicleNumber: z.string().optional(),
});

type FormSchemaType = z.infer<typeof formSchema>;

const formatAMPMToTimeParts = (ampmTime: string): { hour: string; minute: string; period: 'AM' | 'PM' } => {
    if (!ampmTime) return { hour: '01', minute: '00', period: 'AM' };
    const match = ampmTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
    if (!match) return { hour: '01', minute: '00', period: 'AM' };

    let [, hours, minutes, period] = match;
    
    return {
        hour: parseInt(hours, 10).toString().padStart(2, '0'),
        minute: minutes,
        period: period.toUpperCase() as 'AM' | 'PM',
    };
};

const hoursOptions = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
const minutesOptions = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

export default function EntryForm({ isOpen, setIsOpen, entry, onSubmit, vendors }: EntryFormProps) {
  const form = useForm<FormSchemaType>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      vendorName: '',
      date: new Date(),
      loadNumbers: 1,
      costPerLoad: 350,
      paymentStatus: 'Unpaid',
      timings: [{ hour: '08', minute: '00', period: 'AM' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "timings",
  });

  const vendorNames = useMemo(() => vendors.map(v => v.name), [vendors]);
  const watchVendorName = form.watch("vendorName");

  useEffect(() => {
    if (watchVendorName) {
      const selectedVendor = vendors.find(v => v.name === watchVendorName);
      if (selectedVendor && selectedVendor.costPerLoad > 0) {
        form.setValue('costPerLoad', selectedVendor.costPerLoad, { shouldValidate: true });
      }
    }
  }, [watchVendorName, vendors, form]);

  useEffect(() => {
    if (entry) {
      form.reset({
        ...entry,
        timings: entry.timings.split(',').map(t => formatAMPMToTimeParts(t.trim())),
        paymentReceivedDate: entry.paymentReceivedDate || undefined,
        amountReceived: entry.amountReceived || undefined,
      });
    } else {
      form.reset({
        vendorName: '',
        date: new Date(),
        loadNumbers: 1,
        costPerLoad: 350,
        paymentStatus: 'Unpaid',
        paymentReceivedDate: undefined,
        amountReceived: undefined,
        timings: [{ hour: '08', minute: '00', period: 'AM' }],
        vehicleNumber: '',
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
    const timingsString = data.timings.map(t => `${t.hour}:${t.minute} ${t.period}`).filter(Boolean).join(', ');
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
                        <FormControl>
                             <Input list="vendor-names" placeholder="e.g., Anand Water Supply" {...field} />
                        </FormControl>
                        <datalist id="vendor-names">
                            {vendorNames.map(name => <option key={name} value={name} />)}
                        </datalist>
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
                
                <FormField control={form.control} name="vehicleNumber" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vehicle Number (Optional)</FormLabel>
                      <FormControl><Input placeholder="e.g., KA-01-AB-1234" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                )} />

                <div>
                    <p className="text-sm font-medium">Total Cost: <span className="text-primary">{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(totalCost)}</span></p>
                </div>

                <FormItem>
                    <FormLabel>Loading Times</FormLabel>
                    <div className="space-y-2">
                        {fields.map((field, index) => (
                        <div key={field.id} className="flex items-center space-x-2">
                            <FormField
                                control={form.control}
                                name={`timings.${index}.hour`}
                                render={({ field }) => (
                                    <FormItem>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger><SelectValue/></SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {hoursOptions.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name={`timings.${index}.minute`}
                                render={({ field }) => (
                                    <FormItem>
                                         <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger><SelectValue/></SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {minutesOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name={`timings.${index}.period`}
                                render={({ field }) => (
                                    <FormItem>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl>
                                                <SelectTrigger><SelectValue/></SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="AM">AM</SelectItem>
                                                <SelectItem value="PM">PM</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </FormItem>
                                )}
                            />
                             <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} disabled={fields.length <= 1}>
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                        </div>
                        ))}
                    </div>
                     <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => append({ hour: '08', minute: '00', period: 'AM' })}
                    >
                      <PlusCircle className="mr-2 h-4 w-4" />
                      Add Time
                    </Button>
                  <FormMessage>{form.formState.errors.timings?.message || form.formState.errors.timings?.root?.message}</FormMessage>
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
