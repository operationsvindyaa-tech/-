
"use client";

import { useState } from 'react';
import type { Entry, Vendor } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { PlusCircle, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

interface VendorPortalProps {
  vendors: Vendor[];
  setEntries: React.Dispatch<React.SetStateAction<Entry[]>>;
}

const timeEntrySchema = z.object({
  hour: z.string().min(1, { message: "Hour is required." }),
  minute: z.string().min(1, { message: "Minute is required." }),
  period: z.enum(["AM", "PM"]),
});

const vendorFormSchema = z.object({
  vendorName: z.string({ required_error: "Please select a vendor."}),
  loadNumbers: z.coerce.number().min(0.1, { message: "Load number must be positive." }),
  timings: z.array(timeEntrySchema).min(1, { message: "At least one loading time is required." }),
});

type VendorFormSchemaType = z.infer<typeof vendorFormSchema>;

const hoursOptions = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
const minutesOptions = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));

export default function VendorPortal({ vendors, setEntries }: VendorPortalProps) {
  const { toast } = useToast();

  const form = useForm<VendorFormSchemaType>({
    resolver: zodResolver(vendorFormSchema),
    defaultValues: {
      loadNumbers: 1,
      timings: [{ hour: '08', minute: '00', period: 'AM' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "timings",
  });

  const handleFormSubmit = (data: VendorFormSchemaType) => {
    const timingsString = data.timings.map(t => `${t.hour}:${t.minute} ${t.period}`).join(', ');

    const newEntry: Entry = {
      id: `vendor-entry-${Date.now()}`,
      vendorName: data.vendorName,
      date: new Date(),
      loadNumbers: data.loadNumbers,
      costPerLoad: 350, // Default value, admin can change later
      paymentStatus: 'Unpaid',
      timings: timingsString,
    };

    setEntries(prev => [newEntry, ...prev]);
    toast({
      title: "Success!",
      description: `Entry for ${format(new Date(), 'PPP')} submitted successfully.`,
    });
    form.reset({
      vendorName: data.vendorName,
      loadNumbers: 1,
      timings: [{ hour: '08', minute: '00', period: 'AM' }],
    });
  };
  
  const selectedVendor = form.watch('vendorName');

  return (
    <div className="space-y-6">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>Vendor Load Entry Portal</CardTitle>
          <CardDescription>Select your name and enter the load details for today.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="vendorName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Vendor</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select your vendor name..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {vendors.map(vendor => (
                          <SelectItem key={vendor.id} value={vendor.name}>
                            {vendor.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {selectedVendor && (
                <Card className="bg-muted/50">
                  <CardHeader>
                    <CardTitle className='text-xl'>Submit Entry for {format(new Date(), 'MMMM dd, yyyy')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <FormField
                      control={form.control}
                      name="loadNumbers"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Number of Loads</FormLabel>
                          <FormControl>
                            <Input type="number" step="0.1" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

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
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent>{hoursOptions.map(h => <SelectItem key={h} value={h}>{h}</SelectItem>)}</SelectContent>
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
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
                                    <SelectContent>{minutesOptions.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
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
                                    <FormControl><SelectTrigger><SelectValue/></SelectTrigger></FormControl>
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
                      <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => append({ hour: '08', minute: '00', period: 'AM' })}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Time
                      </Button>
                      <FormMessage>{form.formState.errors.timings?.message || form.formState.errors.timings?.root?.message}</FormMessage>
                    </FormItem>
                  </CardContent>
                </Card>
              )}
               <Button type="submit" className="w-full" disabled={!selectedVendor}>Submit Today's Entry</Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
