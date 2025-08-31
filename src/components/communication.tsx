
"use client";

import { useState, useMemo, useEffect } from 'react';
import type { Vendor, Entry, Template } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { MoreHorizontal, Edit, Trash2, PlusCircle, Calendar as CalendarIcon } from 'lucide-react';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Popover, PopoverTrigger, PopoverContent } from './ui/popover';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';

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

const initialTemplates: Template[] = [
    { id: 'tpl-1', name: 'Initial Payment Reminder', content: 'Dear {{contactPerson}},\n\nThis is a friendly reminder regarding the outstanding payment of {{balance}} for the water supply services.\n\nPlease let us know when we can expect the payment.\n\nThank you,\nVindyaa Aqua Services' },
    { id: 'tpl-2', name: 'Load Update Request', content: 'Dear {{contactPerson}},\n\nThis is a friendly reminder to please provide the load details for {{date}}.\n\nThank you,\nVindyaa Aqua Services' },
];


const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount);
};

export default function Communication({ vendors, entries }: CommunicationProps) {
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [selectedVendor, setSelectedVendor] = useState<Vendor | VendorWithBalance | null>(null);
  const [message, setMessage] = useState('');
  const [reminderType, setReminderType] = useState<'payment' | 'loadUpdate' | null>(null);
  const { toast } = useToast();
  
  const [templates, setTemplates] = useState<Template[]>(initialTemplates);
  const [isTemplateFormOpen, setIsTemplateFormOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateContent, setTemplateContent] = useState('');
  const [loadReminderDate, setLoadReminderDate] = useState<Date | undefined>(new Date());

  const { vendorsWithBalance, vendorsWithoutEntryForDate } = useMemo(() => {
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
      
    // Find vendors without an entry for the selected date
    const selectedDateStr = loadReminderDate ? format(loadReminderDate, 'yyyy-MM-dd') : '';
    const vendorsWithEntryOnDate = new Set(
        entries
            .filter(e => format(e.date, 'yyyy-MM-dd') === selectedDateStr)
            .map(e => e.vendorName)
    );
    const vendorsMissingEntry = vendors.filter(v => !vendorsWithEntryOnDate.has(v.name));

    return { 
        vendorsWithBalance: vendorsWithOutstandingBalance, 
        vendorsWithoutEntryForDate: vendorsMissingEntry
    };
  }, [vendors, entries, loadReminderDate]);

  const fillTemplate = (templateContent: string, vendor: Vendor | VendorWithBalance, type: 'payment' | 'loadUpdate') => {
      let filledContent = templateContent.replace(/{{contactPerson}}/g, vendor.contactPerson || vendor.name);
      if (type === 'payment' && 'balance' in vendor) {
          filledContent = filledContent.replace(/{{balance}}/g, formatCurrency(vendor.balance));
      }
      if (type === 'loadUpdate' && loadReminderDate) {
          filledContent = filledContent.replace(/{{date}}/g, format(loadReminderDate, 'MMMM dd, yyyy'));
      }
      return filledContent;
  }

  const handleOpenReminder = (vendor: Vendor | VendorWithBalance, type: 'payment' | 'loadUpdate') => {
    setSelectedVendor(vendor);
    setReminderType(type);
    
    const defaultTemplate = templates.find(t => type === 'payment' ? t.name.toLowerCase().includes('payment') : t.name.toLowerCase().includes('load'));
    if (defaultTemplate) {
        setMessage(fillTemplate(defaultTemplate.content, vendor, type));
    } else {
        setMessage('');
    }
    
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

  useEffect(() => {
    if (editingTemplate) {
        setTemplateName(editingTemplate.name);
        setTemplateContent(editingTemplate.content);
    } else {
        setTemplateName('');
        setTemplateContent('');
    }
  }, [editingTemplate, isTemplateFormOpen]);
  
  const handleOpenTemplateForm = (template: Template | null) => {
    setEditingTemplate(template);
    setIsTemplateFormOpen(true);
  }

  const handleTemplateFormSubmit = () => {
    if (!templateName.trim() || !templateContent.trim()) {
      toast({ variant: "destructive", title: "Error", description: "Template name and content cannot be empty." });
      return;
    }
    
    if (editingTemplate) {
        setTemplates(templates.map(t => t.id === editingTemplate.id ? { ...editingTemplate, name: templateName, content: templateContent } : t));
        toast({ title: "Success", description: "Template updated." });
    } else {
        const newTemplate: Template = {
            id: `tpl-${Date.now()}`,
            name: templateName,
            content: templateContent,
        };
        setTemplates([...templates, newTemplate]);
        toast({ title: "Success", description: "New template created." });
    }
    
    setIsTemplateFormOpen(false);
  }
  
  const handleDeleteTemplate = (id: string) => {
    setTemplates(templates.filter(t => t.id !== id));
    toast({ title: "Success", description: "Template deleted." });
  }
  
  const handleTemplateSelect = (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if(template && selectedVendor && reminderType) {
        setMessage(fillTemplate(template.content, selectedVendor, reminderType));
    }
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
        <CardHeader className="flex flex-row items-center justify-between">
            <div>
                <CardTitle>Load Update Reminders</CardTitle>
                <CardDescription>Remind vendors to submit their load details for a specific date.</CardDescription>
            </div>
            <Popover>
                <PopoverTrigger asChild>
                    <Button
                    variant={"outline"}
                    className={cn(
                        "w-[240px] justify-start text-left font-normal",
                        !loadReminderDate && "text-muted-foreground"
                    )}
                    >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {loadReminderDate ? format(loadReminderDate, "PPP") : <span>Pick a date</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="end">
                    <Calendar
                    mode="single"
                    selected={loadReminderDate}
                    onSelect={setLoadReminderDate}
                    initialFocus
                    />
                </PopoverContent>
            </Popover>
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
              {vendorsWithoutEntryForDate.length > 0 ? (
                vendorsWithoutEntryForDate.map((vendor) => (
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
                    All vendors have submitted their loads for this date.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
            <div className="flex justify-between items-center">
                <div>
                    <CardTitle>Template Management</CardTitle>
                    <CardDescription>Create and manage your standard communication templates.</CardDescription>
                </div>
                <Button onClick={() => handleOpenTemplateForm(null)}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    New Template
                </Button>
            </div>
        </CardHeader>
        <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Template Name</TableHead>
                        <TableHead>Content</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {templates.map(template => (
                        <TableRow key={template.id}>
                            <TableCell className="font-medium">{template.name}</TableCell>
                            <TableCell className="text-muted-foreground truncate max-w-sm">{template.content}</TableCell>
                            <TableCell className="text-right">
                                <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                    <span className="sr-only">Open menu</span>
                                    <MoreHorizontal className="h-4 w-4" />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleOpenTemplateForm(template)}><Edit className="mr-2 h-4 w-4"/> Edit</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleDeleteTemplate(template.id)} className="text-red-600"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem>
                                </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </CardContent>
      </Card>

      <Dialog open={isReminderOpen} onOpenChange={setIsReminderOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{getDialogTitle()}</DialogTitle>
            <DialogDescription>
              To: {selectedVendor?.name} ({selectedVendor?.phoneNumber})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
                <Label>Select Template</Label>
                <Select onValueChange={handleTemplateSelect}>
                    <SelectTrigger>
                        <SelectValue placeholder="Choose a template..." />
                    </SelectTrigger>
                    <SelectContent>
                        {templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
            <div className="space-y-2">
                <Label htmlFor="reminder-message">Message</Label>
                <Textarea 
                    id="reminder-message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={8}
                />
                <p className="text-xs text-muted-foreground">Placeholders like {'{{contactPerson}}'}, {'{{balance}}'}, {'{{date}}'} will be auto-filled.</p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsReminderOpen(false)}>Cancel</Button>
            <Button type="button" onClick={handleSendReminder}>Send on WhatsApp</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isTemplateFormOpen} onOpenChange={setIsTemplateFormOpen}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle>{editingTemplate ? 'Edit Template' : 'Create New Template'}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
                <div className="space-y-2">
                    <Label htmlFor="template-name">Template Name</Label>
                    <Input id="template-name" value={templateName} onChange={e => setTemplateName(e.target.value)} placeholder="e.g., Friendly Payment Reminder" />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="template-content">Template Content</Label>
                    <Textarea id="template-content" value={templateContent} onChange={e => setTemplateContent(e.target.value)} rows={8} placeholder="Enter your message template here..." />
                    <p className="text-xs text-muted-foreground">Use placeholders: {'{{contactPerson}}'}, {'{{balance}}'}, {'{{date}}'}</p>
                </div>
            </div>
            <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsTemplateFormOpen(false)}>Cancel</Button>
                <Button type="button" onClick={handleTemplateFormSubmit}>Save Template</Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
