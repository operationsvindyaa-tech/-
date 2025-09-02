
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
import { PlusCircle, Trash2, LogOut, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';

interface VendorPortalProps {
  vendors: Vendor[];
  setEntries: React.Dispatch<React.SetStateAction<Entry[]>>;
}

const loginSchema = z.object({
  username: z.string().min(1, "Username is required."),
  password: z.string().min(1, "Password is required."),
});
type LoginSchemaType = z.infer<typeof loginSchema>;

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


function LoginForm({ onLogin, vendors }: { onLogin: (vendor: Vendor) => void, vendors: Vendor[] }) {
    const { toast } = useToast();
    const [isLoading, setIsLoading] = useState(false);

    const form = useForm<LoginSchemaType>({
        resolver: zodResolver(loginSchema),
        defaultValues: { username: '', password: '' }
    });

    const handleLogin = (data: LoginSchemaType) => {
        setIsLoading(true);
        // Simulate network delay
        setTimeout(() => {
            const vendor = vendors.find(v => v.username === data.username && v.password === data.password);
            if (vendor) {
                onLogin(vendor);
            } else {
                toast({
                    variant: "destructive",
                    title: "Login Failed",
                    description: "Invalid username or password. Please try again.",
                });
            }
            setIsLoading(false);
        }, 500);
    };

    return (
        <Card className="max-w-sm mx-auto">
            <CardHeader>
                <CardTitle>Vendor Login</CardTitle>
                <CardDescription>Enter your credentials to access the portal.</CardDescription>
            </CardHeader>
            <CardContent>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(handleLogin)} className="space-y-4">
                        <FormField
                            control={form.control}
                            name="username"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Username</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Your username" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="password"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Password</FormLabel>
                                    <FormControl>
                                        <Input type="password" placeholder="Your password" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit" className="w-full" disabled={isLoading}>
                             {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                             {isLoading ? 'Verifying...' : 'Login'}
                        </Button>
                    </form>
                </Form>
            </CardContent>
        </Card>
    )
}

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
                <CardTitle>Welcome, {vendor.name}</CardTitle>
                <CardDescription>Enter the load details for today, {format(new Date(), 'MMMM dd, yyyy')}.</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={onLogout}><LogOut className="mr-2 h-4 w-4"/> Logout</Button>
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


export default function VendorPortal({ vendors, setEntries }: VendorPortalProps) {
  const [loggedInVendor, setLoggedInVendor] = useState<Vendor | null>(() => {
    if (typeof window !== 'undefined') {
        const storedVendor = sessionStorage.getItem('loggedInVendor');
        return storedVendor ? JSON.parse(storedVendor) : null;
    }
    return null;
  });

  useState(() => {
    if (typeof window !== 'undefined') {
        sessionStorage.setItem('vendors', JSON.stringify(vendors));
    }
  });

  const handleLogin = (vendor: Vendor) => {
    setLoggedInVendor(vendor);
    if (typeof window !== 'undefined') {
        sessionStorage.setItem('loggedInVendor', JSON.stringify(vendor));
    }
  };

  const handleLogout = () => {
    setLoggedInVendor(null);
    if (typeof window !== 'undefined') {
        sessionStorage.removeItem('loggedInVendor');
    }
  };

  return (
    <div className="space-y-6">
      {!loggedInVendor ? (
        <LoginForm vendors={vendors} onLogin={handleLogin} />
      ) : (
        <EntryForm vendor={loggedInVendor} setEntries={setEntries} onLogout={handleLogout}/>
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
