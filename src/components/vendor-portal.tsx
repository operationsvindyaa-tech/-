
"use client";

import { useState } from 'react';
import type { Entry, Vendor } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { PlusCircle, Trash2, LogOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';

interface VendorPortalProps {
  vendors: Vendor[];
  setEntries: React.Dispatch<React.SetStateAction<Entry[]>>;
}


const timeEntrySchema = z.object({
  hour: z.string().min(1, { message: "Hour is required." }),
  minute: z.string().min(1, { message: "Minute is required." }),
  period: z.enum(["AM", "PM"]),
});

const entrySchema = z.object({
  vehicleNumber: z.string().min(1, "Vehicle number is required."),
  loadNumbers: z.coerce.number().min(0.1, { message: "Load number must be positive." }),
  timings: z.array(timeEntrySchema).min(1, { message: "At least one loading time is required." }),
});
type EntrySchemaType = z.infer<typeof entrySchema>;


const hoursOptions = Array.from({ length: 12 }, (_, i) => (i + 1).toString().padStart(2, '0'));
const minutesOptions = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'));


function EntryForm({ vendor, setEntries, onLogout }: { vendor: Vendor, setEntries: VendorPortalProps['setEntries'], onLogout: () => void }) {
  const { toast } = useToast();

  const form = useForm<EntrySchemaType>({
    resolver: zodResolver(entrySchema),
    defaultValues: {
      vehicleNumber: vendor.vehicleNumbers[0] || '',
      loadNumbers: 1,
      timings: [{ hour: '08', minute: '00', period: 'AM' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "timings",
  });

  const handleFormSubmit = (data: EntrySchemaType) => {
    const timingsString = data.timings.map(t => `${t.hour}:${t.minute} ${t.period}`).join(', ');

    const newEntry: Entry = {
      id: `vendor-entry-${Date.now()}`,
      vendorName: vendor.name,
      date: new Date(),
      vehicleNumber: data.vehicleNumber,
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
      vehicleNumber: vendor.vehicleNumbers[0] || '',
      loadNumbers: 1,
      timings: [{ hour: '08', minute: '00', period: 'AM' }],
    });
  };
  
  return (
    <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
                <CardTitle>Submit Load Details for {vendor.name}</CardTitle>
                <CardDescription>Enter the load details for today, {format(new Date(), 'MMMM dd, yyyy')}.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onLogout}><LogOut className="mr-2 h-4 w-4"/> Change Vendor</Button>
          </div>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
                <FormField
                    control={form.control}
                    name="vehicleNumber"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Vehicle Number</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select a vehicle" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {vendor.vehicleNumbers.map(v => (
                                        <SelectItem key={v} value={v}>{v}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                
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
                <Button type="submit" className="w-full">Submit Today's Entry</Button>
            </form>
          </Form>
        </CardContent>
    </Card>
  )
}

function VendorSelection({ vendors, onVendorSelect }: { vendors: Vendor[], onVendorSelect: (vendor: Vendor) => void }) {
    const [selectedVendorId, setSelectedVendorId] = useState('');

    const handleProceed = () => {
        const vendor = vendors.find(v => v.id === selectedVendorId);
        if (vendor) {
            onVendorSelect(vendor);
        }
    }

    return (
        <Card className="max-w-sm mx-auto">
            <CardHeader>
                <CardTitle>Vendor Portal</CardTitle>
                <CardDescription>Select a vendor to enter their load details for the day.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Select value={selectedVendorId} onValueChange={setSelectedVendorId}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select a vendor..." />
                    </SelectTrigger>
                    <SelectContent>
                        {vendors.map(vendor => (
                            <SelectItem key={vendor.id} value={vendor.id}>{vendor.name}</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Button onClick={handleProceed} disabled={!selectedVendorId} className="w-full">
                    Proceed
                </Button>
            </CardContent>
        </Card>
    );
}

export default function VendorPortal({ vendors, setEntries }: VendorPortalProps) {
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);

  return (
    <div className="space-y-6">
      {!selectedVendor ? (
        <VendorSelection vendors={vendors} onVendorSelect={setSelectedVendor} />
      ) : (
        <EntryForm vendor={selectedVendor} setEntries={setEntries} onLogout={() => setSelectedVendor(null)}/>
      )}
       <Alert className="max-w-2xl mx-auto mt-8">
        <AlertTitle>For App Owners</AlertTitle>
        <AlertDescription>
            You can manage vendor login credentials and their registered vehicle numbers from the "Vendors" tab in the main application.
        </AlertDescription>
       </Alert>
    </div>
  );
}
