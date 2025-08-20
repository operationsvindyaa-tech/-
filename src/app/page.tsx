
"use client";

import { useState, useMemo, useRef } from "react";
import type { Entry, EntryFormValues, Expense } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bot, Droplets, PlusCircle, LayoutDashboard, Book, Landmark, Upload, Download, Wallet, Printer } from "lucide-react";
import Dashboard from "@/components/dashboard";
import DataTable from "@/components/data-table";
import EntryForm from "@/components/entry-form";
import PredictDeliveryDialog from "@/components/predict-delivery-dialog";
import { Sidebar, SidebarContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import Accounting from "@/components/accounting";
import * as XLSX from 'xlsx';
import { useToast } from "@/hooks/use-toast";
import DailyExpenses from "@/components/daily-expenses";


const initialEntries: Entry[] = [
  { id: '1', vendorName: 'Anand Water Supply', date: new Date('2024-07-22'), loadNumbers: 5, costPerLoad: 1200, paymentStatus: 'Paid', amountReceived: 6000, paymentReceivedDate: new Date('2024-07-22'), timings: '7:38 AM, 12:17 PM, 2:11 PM, 3:27 PM, 5:04 PM' },
  { id: '2', vendorName: 'Suresh Tankers', date: new Date('2024-07-22'), loadNumbers: 8, costPerLoad: 1100, paymentStatus: 'Unpaid', timings: '8:02 AM, 9:30 AM, 11:15 AM, 1:00 PM, 2:45 PM, 4:20 PM, 6:00 PM, 7:30 PM' },
  { id: '3', vendorName: 'Krishna Water Service', date: new Date('2024-07-21'), loadNumbers: 3, costPerLoad: 1250, paymentStatus: 'Paid', amountReceived: 3750, paymentReceivedDate: new Date('2024-07-21'), timings: '11:05 AM, 2:30 PM, 5:00 PM' },
  { id: '4', vendorName: 'Modern Water Supply', date: new Date('2024-07-21'), loadNumbers: 10, costPerLoad: 1000, paymentStatus: 'Partially Paid', amountReceived: 5000, paymentReceivedDate: new Date('2024-07-22'), timings: '8:00 AM, 9:00 AM, 10:00 AM, 11:00 AM, 12:00 PM, 2:00 PM, 3:00 PM, 4:00 PM, 5:00 PM, 6:00 PM' },
  { id: '5', vendorName: 'Anand Water Supply', date: new Date('2024-07-20'), loadNumbers: 4, costPerLoad: 1200, paymentStatus: 'Paid', amountReceived: 4800, paymentReceivedDate: new Date('2024-07-20'), timings: '9:10 AM, 1:30 PM, 3:45 PM, 5:50 PM' },
  { id: '6', vendorName: 'Ganga Water Suppliers', date: new Date('2024-07-20'), loadNumbers: 6, costPerLoad: 1150, paymentStatus: 'Unpaid', timings: '10:00 AM, 12:30 PM, 2:30 PM, 4:30 PM, 6:30 PM, 8:00 PM' },
  { id: '7', vendorName: 'Suresh Tankers', date: new Date('2024-07-19'), loadNumbers: 7, costPerLoad: 1100, paymentStatus: 'Paid', amountReceived: 7700, paymentReceivedDate: new Date('2024-07-19'), timings: '9:00 AM, 10:30 AM, 12:00 PM, 1:30 PM, 3:00 PM, 4:30 PM, 6:00 PM' },
  { id: '8', vendorName: 'Krishna Water Service', date: new Date('2024-07-19'), loadNumbers: 3, costPerLoad: 1250, paymentStatus: 'Paid', amountReceived: 3750, paymentReceivedDate: new Date('2024-07-19'), timings: '10:45 AM, 1:15 PM, 4:00 PM' },
  { id: '9', vendorName: 'Modern Water Supply', date: new Date('2024-07-18'), loadNumbers: 12, costPerLoad: 1000, paymentStatus: 'Paid', amountReceived: 12000, paymentReceivedDate: new Date('2024-07-18'), timings: '8:30 AM, 9:30 AM, 10:30 AM, 11:30 AM, 12:30 PM, 1:30 PM, 2:30 PM, 3:30 PM, 4:30 PM, 5:30 PM, 6:30 PM, 7:30 PM' },
  { id: '10', vendorName: 'Anand Water Supply', date: new Date('2024-07-18'), loadNumbers: 5.5, costPerLoad: 1200, paymentStatus: 'Paid', amountReceived: 6600, paymentReceivedDate: new Date('2024-07-18'), timings: '9:00 AM, 11:00 AM, 1:00 PM, 3:00 PM, 5:00 PM, 6:00PM' },
];

const initialExpenses: Expense[] = [
  { id: 'exp1', date: new Date('2024-07-22'), category: 'Office Supplies', description: 'Printer paper and ink', amount: 2500 },
  { id: 'exp2', date: new Date('2024-07-20'), category: 'Maintenance', description: 'Tanker tire repair', amount: 8000 },
  { id: 'exp3', date: new Date('2024-07-15'), category: 'Electricity', description: 'Monthly electricity bill', amount: 15000 },
];


export default function Home() {
  const [entries, setEntries] = useState<Entry[]>(initialEntries);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPredictionOpen, setIsPredictionOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [activePage, setActivePage] = useState("dashboard");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleOpenForm = (entry: Entry | null) => {
    setEditingEntry(entry);
    setIsFormOpen(true);
  };

  const handleFormSubmit = (data: EntryFormValues) => {
    if (editingEntry) {
      // Edit existing entry
      setEntries(entries.map(e => e.id === editingEntry.id ? { ...editingEntry, ...data } : e));
    } else {
      // Add new entry
      const newEntry: Entry = {
        ...data,
        id: Date.now().toString(),
      };
      setEntries([newEntry, ...entries]);
    }
    setIsFormOpen(false);
    setEditingEntry(null);
  };
  
  const handleDeleteEntry = (id: string) => {
    setEntries(entries.filter(e => e.id !== id));
  }

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [entries]);
  
  const handleDownloadExcel = () => {
    const dataToExport = entries.map(entry => ({
      'Date': entry.date.toLocaleDateString(),
      'Vendor Name': entry.vendorName,
      'Loads': entry.loadNumbers,
      'Cost Per Load': entry.costPerLoad,
      'Total Cost': entry.loadNumbers * entry.costPerLoad,
      'Payment Status': entry.paymentStatus,
      'Amount Received': entry.amountReceived,
      'Payment Received Date': entry.paymentReceivedDate ? entry.paymentReceivedDate.toLocaleDateString() : 'N/A',
      'Timings': entry.timings,
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Daily Log");
    XLSX.writeFile(workbook, "VindyaaAquaServices_DailyLog.xlsx");
    toast({ title: "Success", description: "Daily log downloaded as Excel file." });
  };
  
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json: any[] = XLSX.utils.sheet_to_json(worksheet);

        const newEntries: Entry[] = json.map((row, index) => {
          // Basic validation
          if (!row['Vendor Name'] || !row['Date'] || !row['Loads']) {
            throw new Error(`Row ${index + 2} is missing required data.`);
          }
          
          const excelDateToJSDate = (serial: number) => {
             const utc_days  = Math.floor(serial - 25569);
             const utc_value = utc_days * 86400;                                        
             const date_info = new Date(utc_value * 1000);
             return new Date(date_info.getFullYear(), date_info.getMonth(), date_info.getDate());
          }
          
          let date;
          if (typeof row['Date'] === 'number') {
            date = excelDateToJSDate(row['Date']);
          } else if (typeof row['Date'] === 'string') {
            date = new Date(row['Date']);
          } else {
             throw new Error(`Invalid date format in row ${index + 2}.`);
          }

          if (isNaN(date.getTime())) {
            throw new Error(`Invalid date format in row ${index + 2}: ${row['Date']}`);
          }
          
          let paymentDate;
          if (row['Payment Received Date'] && row['Payment Received Date'] !== 'N/A') {
              if (typeof row['Payment Received Date'] === 'number') {
                  paymentDate = excelDateToJSDate(row['Payment Received Date']);
              } else {
                  paymentDate = new Date(row['Payment Received Date']);
              }
              if(isNaN(paymentDate.getTime())) paymentDate = undefined;
          }

          return {
            id: `uploaded-${Date.now()}-${index}`,
            vendorName: row['Vendor Name'],
            date: date,
            loadNumbers: Number(row['Loads']),
            costPerLoad: Number(row['Cost Per Load']),
            paymentStatus: row['Payment Status'] || 'Unpaid',
            amountReceived: row['Amount Received'] ? Number(row['Amount Received']) : undefined,
            paymentReceivedDate: paymentDate,
            timings: row['Timings'] || '',
          };
        });

        setEntries(prev => [...prev, ...newEntries]);
        toast({ title: "Success", description: "Data uploaded successfully." });
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Upload Failed",
          description: error.message || "An error occurred while parsing the file.",
        });
      } finally {
        // Reset file input
        if(fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handlePrint = () => {
    window.print();
  };


  return (
    <SidebarProvider>
      <Sidebar className="no-print">
        <SidebarHeader>
          <div className="flex items-center space-x-2 px-2">
            <Droplets className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-bold text-foreground">Vindyaa Aqua Services</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Dashboard" isActive={activePage === 'dashboard'} onClick={() => setActivePage('dashboard')}>
                <LayoutDashboard />
                <span>Dashboard</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Daily Log" isActive={activePage === 'daily-log'} onClick={() => setActivePage('daily-log')}>
                <Book />
                <span>Daily Log</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Daily Expenses" isActive={activePage === 'daily-expenses'} onClick={() => setActivePage('daily-expenses')}>
                <Wallet />
                <span>Daily Expenses</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Accounts" isActive={activePage === 'accounts'} onClick={() => setActivePage('accounts')}>
                <Landmark />
                <span>Accounts</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b no-print">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-2">
                <SidebarTrigger className="md:hidden" />
                <h1 className="text-2xl font-bold text-foreground">
                  {activePage === 'dashboard' && 'Dashboard'}
                  {activePage === 'daily-log' && 'Daily Log'}
                  {activePage === 'daily-expenses' && 'Daily Expenses'}
                  {activePage === 'accounts' && 'Accounts'}
                </h1>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline" onClick={handlePrint}>
                  <Printer className="mr-2 h-4 w-4" />
                  Print Page
                </Button>
                <Button variant="outline" onClick={() => setIsPredictionOpen(true)}>
                  <Bot className="mr-2 h-4 w-4" />
                  Predict Loading
                </Button>
                <Button onClick={() => handleOpenForm(null)}>
                  <PlusCircle className="mr-2 h-4 w-4" />
                  New Entry
                </Button>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-grow container mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
          {activePage === 'dashboard' && <Dashboard entries={entries} expenses={expenses} />}
          
          {activePage === 'daily-log' && (
            <Card className="shadow-sm">
              <CardHeader>
                  <div className="flex justify-between items-center">
                    <div>
                      <CardTitle>Daily Log & Accounting</CardTitle>
                      <CardDescription>Manage, import, and export your daily water supply entries.</CardDescription>
                    </div>
                    <div className="flex items-center space-x-2 no-print">
                        <input
                          type="file"
                          ref={fileInputRef}
                          className="hidden"
                          accept=".xlsx, .xls"
                          onChange={handleFileUpload}
                        />
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                          <Upload className="mr-2 h-4 w-4" />
                          Upload Excel
                        </Button>
                        <Button variant="outline" onClick={handleDownloadExcel}>
                          <Download className="mr-2 h-4 w-4" />
                          Download Excel
                        </Button>
                    </div>
                  </div>
              </CardHeader>
              <CardContent>
                <DataTable 
                  entries={sortedEntries} 
                  onEdit={handleOpenForm}
                  onDelete={handleDeleteEntry}
                />
              </CardContent>
            </Card>
          )}

          {activePage === 'daily-expenses' && (
            <DailyExpenses 
              expenses={expenses}
              setExpenses={setExpenses}
            />
          )}

          {activePage === 'accounts' && <Accounting entries={entries} expenses={expenses} />}

        </main>

        <EntryForm
          isOpen={isFormOpen}
          setIsOpen={setIsFormOpen}
          entry={editingEntry}
          onSubmit={handleFormSubmit}
        />
        
        <PredictDeliveryDialog
          isOpen={isPredictionOpen}
          setIsOpen={setIsPredictionOpen}
          entries={entries}
        />

        <footer className="text-center p-4 text-sm text-muted-foreground no-print">
          Vindyaa Aqua Services
        </footer>
      </SidebarInset>
    </SidebarProvider>
  );
}
