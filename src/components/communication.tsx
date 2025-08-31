
"use client";

import { useState, useMemo } from 'react';
import type { Vendor, Entry } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { format } from 'date-fns';

interface CommunicationProps {
  vendors: Vendor[];
  entries: Entry[];
}

interface VendorWithBalance {
  id: string;
  name: string;
  phoneNumber: string;
  contactPerson: string;
  balance: number;
}

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount);
};

export default function Communication({ vendors, entries }: CommunicationProps) {
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | VendorWithBalance | null>(null);
  const [message, setMessage] = useState('');
  const [reminderType, setReminderType] = useState<'payment' | 'loadUpdate' | null>(null);
  const { toast } = useToast();

  const { vendorsWithBalance, vendorsWithoutTodayEntry } = useMemo(() => {
    // Calculate balances
    const vendorBalances: Record<string, number> = {};
    entries.forEach(entry => {
      const totalCost = entry.loadNumbers * entry.costPerLoad;
      const amountPaid = entry.amountReceived || 0;
      const balance = totalCost - amountPaid;
      if (!vendorBalances[entry.vendorName]) {
        vendorBalances[entry.vendorName] = 0;
      }
      vendorBalances[entry.vendorName] += balance;
    });

    const vendorsWithOutstandingBalance = vendors
      .map(vendor => ({
        ...vendor,
        balance: vendorBalances[vendor.name] || 0,
      }))
      .filter(vendor => vendor.balance > 0)
      .sort((a, b) => b.balance - a.balance);
      
    // Find vendors without today's entry
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const vendorsWithTodayEntry = new Set(
        entries
            .filter(e => format(e.date, 'yyyy-MM-dd') === todayStr)
            .map(e => e.vendorName)
    );
    const vendorsMissingEntry = vendors.filter(v => !vendorsWithTodayEntry.has(v.name));

    return { 
        vendorsWithBalance: vendorsWithOutstandingBalance, 
        vendorsWithoutTodayEntry: vendorsMissingEntry
    };
  }, [vendors, entries]);

  const handleOpenReminder = (vendor: Vendor | VendorWithBalance, type: 'payment' | 'loadUpdate') => {
    setSelectedVendor(vendor);
    setReminderType(type);
    let template = '';
    if (type === 'payment' && 'balance' in vendor) {
      template = `Dear ${vendor.contactPerson || vendor.name},\n\nThis is a friendly reminder regarding the outstanding payment of ${formatCurrency(vendor.balance)} for the water supply services.\n\nPlease let us know when we can expect the payment.\n\nThank you,\nVindyaa Aqua Services`;
    } else if (type === 'loadUpdate') {
      template = `Dear ${vendor.contactPerson || vendor.name},\n\nThis is a friendly reminder to please provide the load details for today, ${format(new Date(), 'MMMM dd, yyyy')}.\n\nThank you,\nVindyaa Aqua Services`;
    }
    setMessage(template);
    setIsReminderOpen(true);
  };

  const handleSendReminder = () => {
    if (!selectedVendor || !selectedVendor.phoneNumber) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Vendor phone number is not available.",
      });
      return;
    }

    const encodedMessage = encodeURIComponent(message);
    // Remove non-digit characters from phone number
    const phoneNumber = selectedVendor.phoneNumber.replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
    setIsReminderOpen(false);
  };
  
  const getDialogTitle = () => {
      if (reminderType === 'payment') return 'Send Payment Reminder';
      if (reminderType === 'loadUpdate') return 'Send Load Update Reminder';
      return 'Send Reminder';
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Payment Reminders</CardTitle>
          <CardDescription>Send payment reminders to vendors with outstanding balances.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor Name</TableHead>
                <TableHead>Contact Person</TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead className="text-right">Outstanding Balance</TableHead>
                <TableHead className="text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendorsWithBalance.length > 0 ? (
                vendorsWithBalance.map((vendor) => (
                  <TableRow key={vendor.id}>
                    <TableCell className="font-medium">{vendor.name}</TableCell>
                    <TableCell>{vendor.contactPerson || 'N/A'}</TableCell>
                    <TableCell>{vendor.phoneNumber || 'N/A'}</TableCell>
                    <TableCell className="text-right font-semibold text-destructive">
                      {formatCurrency(vendor.balance)}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button size="sm" onClick={() => handleOpenReminder(vendor, 'payment')} disabled={!vendor.phoneNumber}>
                        Send Reminder
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No outstanding balances found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
          <CardTitle>Load Update Reminders</CardTitle>
          <CardDescription>Remind vendors to submit their load details for today.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor Name</TableHead>
                <TableHead>Contact Person</TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead className="text-center">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vendorsWithoutTodayEntry.length > 0 ? (
                vendorsWithoutTodayEntry.map((vendor) => (
                  <TableRow key={vendor.id}>
                    <TableCell className="font-medium">{vendor.name}</TableCell>
                    <TableCell>{vendor.contactPerson || 'N/A'}</TableCell>
                    <TableCell>{vendor.phoneNumber || 'N/A'}</TableCell>
                    <TableCell className="text-center">
                      <Button size="sm" onClick={() => handleOpenReminder(vendor, 'loadUpdate')} disabled={!vendor.phoneNumber}>
                        Send Reminder
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">
                    All vendors have submitted their loads for today.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isReminderOpen} onOpenChange={setIsReminderOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{getDialogTitle()}</DialogTitle>
            <DialogDescription>
              To: {selectedVendor?.name} ({selectedVendor?.phoneNumber})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
                <Label htmlFor="reminder-message">Message Template</Label>
                <Textarea 
                    id="reminder-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={8}
                />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsReminderOpen(false)}>Cancel</Button>
            <Button type="button" onClick={handleSendReminder}>Send on WhatsApp</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
