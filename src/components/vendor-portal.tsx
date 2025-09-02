
"use client";

import { useState, useMemo } from 'react';
import type { Entry, Vendor } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { PlusCircle, Trash2, LogOut, Camera, Calendar as CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format, startOfMonth, subMonths, startOfDay } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import CameraEntryDialog from './camera-entry-dialog';
import { DateRange } from 'react-day-picker';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';


interface VendorPortalProps {
  vendors: Vendor[];
  entries: Entry[];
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

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount);
};


function EntryForm({ vendor, setEntries }: { vendor: Vendor, setEntries: VendorPortalProps['setEntries']}) {
  const { toast } = useToast();
  const [isCameraOpen, setIsCameraOpen] = useState(false);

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
      costPerLoad: vendor.costPerLoad, // Use vendor-specific cost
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
  
  const handleCameraCapture = (vehicleNumber: string) => {
    setIsCameraOpen(false);
    
    // Check if the captured vehicle number belongs to the vendor
    const isVendorVehicle = vendor.vehicleNumbers.some(v => v.toLowerCase().replace(/[^a-z0-9]/g, '') === vehicleNumber.toLowerCase().replace(/[^a-z0-9]/g, ''));

    if (isVendorVehicle) {
        form.setValue('vehicleNumber', vehicleNumber);
        toast({
            title: "Vehicle Detected",
            description: `Vehicle number ${vehicleNumber} recognized. Please complete the entry.`
        });
    } else {
        toast({
            variant: 'destructive',
            title: "Vehicle Not Recognized",
            description: `Vehicle number ${vehicleNumber} is not registered for ${vendor.name}. Please select from the list.`
        });
    }
  }

  return (
    <>
      <Form {...form}>
          <form onSubmit={form.handleSubmit(handleFormSubmit)} className="space-y-6">
              <FormField
                  control={form.control}
                  name="vehicleNumber"
                  render={({ field }) => (
                      <FormItem>
                          <FormLabel>Vehicle Number</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                  <SelectTrigger>
                                      <SelectValue placeholder="Select a vehicle" />
                                  </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                  {vendor.vehicleNumbers.length > 0 ? vendor.vehicleNumbers.map(v => (
                                      <SelectItem key={v} value={v}>{v}</SelectItem>
                                  )) : <SelectItem value="" disabled>No vehicles registered</SelectItem>}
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
              <div className="flex gap-2">
                <Button type="button" variant="outline" className="w-full" onClick={() => setIsCameraOpen(true)}>
                    <Camera className="mr-2 h-4 w-4" />
                    Camera Entry
                </Button>
                <Button type="submit" className="w-full">Submit Manual Entry</Button>
              </div>
          </form>
      </Form>
      <CameraEntryDialog 
        isOpen={isCameraOpen}
        setIsOpen={setIsCameraOpen}
        onCapture={(vehicleNumber, _) => handleCameraCapture(vehicleNumber)}
      />
    </>
  )
}

function AccountSummary({ vendor, entries }: { vendor: Vendor, entries: Entry[] }) {
    const { toast } = useToast();
    const [date, setDate] = useState<DateRange | undefined>({
        from: startOfMonth(subMonths(new Date(), 2)),
        to: new Date(),
    });

    const { vendorEntries, totalCost, totalPaid, balance } = useMemo(() => {
        const allVendorEntries = entries.filter(e => e.vendorName === vendor.name);

        const filteredByDate = allVendorEntries.filter(entry => {
            if (!date?.from) return true;
            const entryDate = startOfDay(entry.date);
            const fromDate = startOfDay(date.from);
            const toDate = date.to ? startOfDay(date.to) : new Date();
            return entryDate >= fromDate && entryDate <= toDate;
        }).sort((a, b) => b.date.getTime() - a.date.getTime());
        
        const cost = filteredByDate.reduce((sum, e) => sum + (e.loadNumbers * e.costPerLoad), 0);
        const paid = filteredByDate.reduce((sum, e) => sum + (e.amountReceived || 0), 0);

        return {
            vendorEntries: filteredByDate,
            totalCost: cost,
            totalPaid: paid,
            balance: cost - paid,
        };
    }, [vendor, entries, date]);

    const handlePayment = () => {
        // In a real app, this would integrate with a payment gateway.
        toast({
            title: "Payment Gateway",
            description: "Payment functionality is a placeholder. No real transaction will be made."
        });
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-end">
                <Popover>
                    <PopoverTrigger asChild>
                    <Button
                        id="date"
                        variant={"outline"}
                        className={cn(
                        "w-[260px] justify-start text-left font-normal",
                        !date && "text-muted-foreground"
                        )}
                    >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date?.from ? (
                        date.to ? (
                            <>
                            {format(date.from, "LLL dd, y")} -{" "}
                            {format(date.to, "LLL dd, y")}
                            </>
                        ) : (
                            format(date.from, "LLL dd, y")
                        )
                        ) : (
                        <span>Pick a date range</span>
                        )}
                    </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                    <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={date?.from}
                        selected={date}
                        onSelect={setDate}
                        numberOfMonths={2}
                    />
                    </PopoverContent>
                </Popover>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader><CardTitle>Total Cost</CardTitle><CardDescription>(for selected period)</CardDescription></CardHeader>
                    <CardContent><p className="text-2xl font-bold">{formatCurrency(totalCost)}</p></CardContent>
                </Card>
                <Card>
                    <CardHeader><CardTitle>Amount Paid</CardTitle><CardDescription>(for selected period)</CardDescription></CardHeader>
                    <CardContent><p className="text-2xl font-bold text-green-600">{formatCurrency(totalPaid)}</p></CardContent>
                </Card>
                 <Card>
                    <CardHeader><CardTitle>Pending Balance</CardTitle><CardDescription>(for selected period)</CardDescription></CardHeader>
                    <CardContent>
                        <p className="text-2xl font-bold text-destructive">{formatCurrency(balance)}</p>
                        {balance > 0 && (
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button className="mt-4 w-full">Pay Now</Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                    <AlertDialogTitle>Confirm Payment</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        You are about to pay the outstanding balance of {formatCurrency(balance)}. This is a simulation and no real money will be charged.
                                    </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={handlePayment}>Proceed</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        )}
                    </CardContent>
                </Card>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Load History</CardTitle>
                    <CardDescription>A complete record of all loads submitted in the selected period.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Date</TableHead>
                                <TableHead>Vehicle No.</TableHead>
                                <TableHead className="text-right">Loads</TableHead>
                                <TableHead className="text-right">Total Cost</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Amount Paid</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {vendorEntries.map(entry => (
                                <TableRow key={entry.id}>
                                    <TableCell>{format(entry.date, 'dd-MM-yyyy')}</TableCell>
                                    <TableCell>{entry.vehicleNumber}</TableCell>
                                    <TableCell className="text-right">{entry.loadNumbers}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(entry.loadNumbers * entry.costPerLoad)}</TableCell>
                                    <TableCell>{entry.paymentStatus}</TableCell>
                                    <TableCell className="text-right">{formatCurrency(entry.amountReceived || 0)}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                         <TableFooter>
                            <TableRow>
                                <TableCell colSpan={3}>Totals</TableCell>
                                <TableCell className="text-right font-bold">{formatCurrency(totalCost)}</TableCell>
                                <TableCell></TableCell>
                                <TableCell className="text-right font-bold">{formatCurrency(totalPaid)}</TableCell>
                            </TableRow>
                        </TableFooter>
                    </Table>
                </CardContent>
            </Card>
        </div>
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

function VendorDashboard({ vendor, entries, setEntries, onLogout }: { vendor: Vendor; entries: Entry[]; setEntries: VendorPortalProps['setEntries']; onLogout: () => void }) {
    return (
        <Card className="max-w-4xl mx-auto">
            <CardHeader>
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle>Welcome, {vendor.name}</CardTitle>
                        <CardDescription>Submit your daily load details or view your account summary.</CardDescription>
                    </div>
                    <Button variant="ghost" size="sm" onClick={onLogout}><LogOut className="mr-2 h-4 w-4"/> Change Vendor</Button>
                </div>
            </CardHeader>
            <CardContent>
                <Tabs defaultValue="submit-load">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="submit-load">Submit Load Details</TabsTrigger>
                        <TabsTrigger value="account-summary">Account Summary</TabsTrigger>
                    </TabsList>
                    <TabsContent value="submit-load" className="pt-6">
                        <EntryForm vendor={vendor} setEntries={setEntries} />
                    </TabsContent>
                    <TabsContent value="account-summary" className="pt-6">
                        <AccountSummary vendor={vendor} entries={entries} />
                    </TabsContent>
                </Tabs>
            </CardContent>
        </Card>
    );
}


export default function VendorPortal({ vendors, entries, setEntries }: VendorPortalProps) {
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);

  return (
    <div className="space-y-6">
      {!selectedVendor ? (
        <VendorSelection vendors={vendors} onVendorSelect={setSelectedVendor} />
      ) : (
        <VendorDashboard vendor={selectedVendor} entries={entries} setEntries={setEntries} onLogout={() => setSelectedVendor(null)}/>
      )}
       <Alert className="max-w-4xl mx-auto mt-8">
        <AlertTitle>For App Owners</AlertTitle>
        <AlertDescription>
            You can manage vendor login credentials and their registered vehicle numbers from the "Vendors" tab in the main application.
        </AlertDescription>
       </Alert>
    </div>
  );
}

    