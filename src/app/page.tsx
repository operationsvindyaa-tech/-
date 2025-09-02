
"use client";

import { useState, useMemo, useRef } from "react";
import type { Entry, EntryFormValues, Expense, Vendor } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bot, Droplets, PlusCircle, LayoutDashboard, Book, Landmark, Upload, Download, Wallet, Printer, Users, Camera, MessageSquare, HomeIcon, Truck } from "lucide-react";
import Dashboard from "@/components/dashboard";
import DataTable from "@/components/data-table";
import EntryForm from "@/components/entry-form";
import PredictDeliveryDialog from "@/components/predict-delivery-dialog";
import { Sidebar, SidebarContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import Accounting from "@/components/accounting";
import * as XLSX from 'xlsx';
import { useToast } from "@/hooks/use-toast";
import DailyExpenses from "@/components/daily-expenses";
import VendorManagement from "@/components/vendor-management";
import CameraEntryDialog from "@/components/camera-entry-dialog";
import Communication from "@/components/communication";
import WelcomeScreen from "@/components/welcome-screen";
import VendorPortal from "@/components/vendor-portal";


const initialVendors: Vendor[] = [
  { id: 'vendor-1', name: 'Anand Water Supply', dateOfJoining: new Date('2024-01-15'), phoneNumber: '9876543210', contactPerson: 'Mr. Anand', vehicleNumbers: ['KA-01-AB-1234'], username: 'anandwater', password: 'password123', costPerLoad: 350 },
  { id: 'vendor-2', name: 'Krishna Water Tankers', dateOfJoining: new Date('2023-11-20'), phoneNumber: '9876543211', contactPerson: 'Mr. Krishna', vehicleNumbers: ['MH-12-CD-5678'], username: 'krishnatankers', password: 'password123', costPerLoad: 380 },
  { id: 'vendor-3', name: 'Shiva Water Services', dateOfJoining: new Date('2024-03-01'), phoneNumber: '9876543212', contactPerson: 'Mr. Shiva', vehicleNumbers: ['TN-22-EF-9101'], username: 'shivawater', password: 'password123', costPerLoad: 360 },
];

const initialEntries: Entry[] = [
  { id: 'entry-1', vendorName: 'Anand Water Supply', date: new Date('2025-03-05'), loadNumbers: 5, costPerLoad: 350, paymentStatus: 'Paid', amountReceived: 1750, paymentReceivedDate: new Date('2025-03-06'), timings: '08:00 AM, 11:30 AM, 02:00 PM, 04:00 PM, 06:00 PM', vehicleNumber: 'KA-01-AB-1234' },
  { id: 'entry-2', vendorName: 'Krishna Water Tankers', date: new Date('2025-03-05'), loadNumbers: 3, costPerLoad: 380, paymentStatus: 'Partially Paid', amountReceived: 500, paymentReceivedDate: new Date('2025-03-07'), timings: '09:00 AM, 01:00 PM, 05:00 PM', vehicleNumber: 'MH-12-CD-5678' },
  { id: 'entry-3', vendorName: 'Shiva Water Services', date: new Date('2025-03-06'), loadNumbers: 4, costPerLoad: 360, paymentStatus: 'Unpaid', timings: '10:00 AM, 12:00 PM, 03:00 PM, 07:00 PM', vehicleNumber: 'TN-22-EF-9101' },
  { id: 'entry-4', vendorName: 'Anand Water Supply', date: new Date('2025-03-07'), loadNumbers: 6, costPerLoad: 350, paymentStatus: 'Paid', amountReceived: 2100, paymentReceivedDate: new Date('2025-03-08'), timings: '08:30 AM, 10:30 AM, 12:30 PM, 02:30 PM, 04:30 PM, 06:30 PM', vehicleNumber: 'KA-01-AB-1234' },
  { id: 'entry-5', vendorName: 'Krishna Water Tankers', date: new Date('2025-03-08'), loadNumbers: 2.5, costPerLoad: 380, paymentStatus: 'Unpaid', timings: '09:30 AM, 01:30 PM, 04:00 PM', vehicleNumber: 'MH-12-CD-5678' },
];

const initialExpenses: Expense[] = [
  { id: 'exp-1', date: new Date('2025-03-01'), category: 'Rent', description: 'Office Rent for March', amount: 5000 },
  { id: 'exp-2', date: new Date('2025-03-10'), category: 'Maintenance', description: 'Truck Repair', amount: 1500 },
  { id: 'exp-3', date: new Date('2025-03-15'), category: 'Salaries', description: 'Staff Salary', amount: 10000 },
];


export default function Home() {
  const [entries, setEntries] = useState<Entry[]>(initialEntries);
  const [expenses, setExpenses] = useState<Expense[]>(initialExpenses);
  const [vendors, setVendors] = useState<Vendor[]>(initialVendors);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPredictionOpen, setIsPredictionOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [activePage, setActivePage] = useState("dashboard");
  const [showWelcome, setShowWelcome] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const sortedEntries = useMemo(() => {
    return [...entries].sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [entries]);

  if (showWelcome) {
    return <WelcomeScreen onGetStarted={() => setShowWelcome(false)} />;
  }

  const handleOpenForm = (entry: Entry | null) => {
    setEditingEntry(entry);
    setIsFormOpen(true);
  };
  
  const handleCameraCapture = (vehicleNumber: string, capturedAt: Date) => {
    setIsCameraOpen(false); // Close camera dialog
    // We can pre-fill more details later if needed
    // For now, just open the form with the current time
    const newEntryForForm: Partial<Entry> = {
      timings: capturedAt.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
      vehicleNumber: vehicleNumber
    };
    setEditingEntry(newEntryForForm as Entry); // Cast to Entry to fit the form's expectation
    setIsFormOpen(true);
    toast({
        title: "Vehicle Detected",
        description: `Vehicle number: ${vehicleNumber}. Please complete the entry details.`
    })
  };


  const handleFormSubmit = (data: EntryFormValues) => {
    if (editingEntry && editingEntry.id) {
      // Edit existing entry
      setEntries(entries.map(e => e.id === editingEntry.id ? { ...editingEntry, ...data } : e));
    } else {
      // Add new entry (works for both manual and camera-initiated)
      const newEntry: Entry = {
        ...data,
        id: Date.now().toString(),
      };
      setEntries([newEntry, ...entries]);
    }
    // Auto-add new vendor from entry form
    const vendorExists = vendors.some(v => v.name.toLowerCase() === data.vendorName.toLowerCase());
    if (!vendorExists) {
        setVendors(prev => [...prev, {id: `vendor-${Date.now()}`, name: data.vendorName, dateOfJoining: new Date(), phoneNumber: '', contactPerson: '', vehicleNumbers: [], username: data.vendorName.toLowerCase().replace(/\s/g, ''), password: 'password123', costPerLoad: data.costPerLoad || 0}]);
    }
    setIsFormOpen(false);
    setEditingEntry(null);
  };
  
  const handleDeleteEntry = (id: string) => {
    setEntries(entries.filter(e => e.id !== id));
  }

  const handleDownloadExcel = () => {
    const dataToExport = entries.map(entry => ({
      'Date': entry.date.toLocaleDateString(),
      'Vendor Name': entry.vendorName,
      'Vehicle Number': entry.vehicleNumber,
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
            vehicleNumber: row['Vehicle Number'] || '',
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
            <Droplets className="h-8 w-8 text-sidebar-primary" />
            <h1 className="text-xl font-bold text-sidebar-foreground">Vindyaa Aqua Services</h1>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Home" isActive={activePage === 'home'} onClick={() => setShowWelcome(true)}>
                <HomeIcon />
                <span>Home</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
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
              <SidebarMenuButton tooltip="Vendors" isActive={activePage === 'vendors'} onClick={() => setActivePage('vendors')}>
                <Users />
                <span>Vendors</span>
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
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Communication" isActive={activePage === 'communication'} onClick={() => setActivePage('communication')}>
                <MessageSquare />
                <span>Communication</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            <SidebarMenuItem>
              <SidebarMenuButton tooltip="Vendor Login" isActive={activePage === 'vendor-login'} onClick={() => setActivePage('vendor-login')}>
                <Truck />
                <span>Vendor Login</span>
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
                <h1 className="text-2xl font-bold">
                  {activePage === 'dashboard' && 'Dashboard'}
                  {activePage === 'daily-log' && 'Daily Log'}
                  {activePage === 'vendors' && 'Vendor Management'}
                  {activePage === 'daily-expenses' && 'Daily Expenses'}
                  {activePage === 'accounts' && 'Accounts'}
                  {activePage === 'communication' && 'Communication'}
                  {activePage === 'vendor-login' && 'Vendor Portal'}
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
                {activePage === 'daily-log' && (
                  <>
                    <Button variant="outline" onClick={() => setIsCameraOpen(true)}>
                        <Camera className="mr-2 h-4 w-4" />
                        Camera Entry
                    </Button>
                    <Button onClick={() => handleOpenForm(null)}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Entry
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-grow container mx-auto p-4 sm:p-6 lg:p-8 space-y-8">
          {activePage === 'dashboard' && <Dashboard entries={entries} expenses={expenses} setActivePage={setActivePage} />}
          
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

          {activePage === 'vendors' && (
            <VendorManagement vendors={vendors} setVendors={setVendors} />
          )}

          {activePage === 'daily-expenses' && (
            <DailyExpenses 
              expenses={expenses}
              setExpenses={setExpenses}
            />
          )}

          {activePage === 'accounts' && <Accounting entries={entries} expenses={expenses} />}

          {activePage === 'communication' && <Communication vendors={vendors} entries={entries} />}
          
          {activePage === 'vendor-login' && <VendorPortal vendors={vendors} entries={entries} setEntries={setEntries} />}

        </main>

        <EntryForm
          isOpen={isFormOpen}
          setIsOpen={setIsFormOpen}
          entry={editingEntry}
          onSubmit={handleFormSubmit}
          vendors={vendors}
        />
        
        <PredictDeliveryDialog
          isOpen={isPredictionOpen}
          setIsOpen={setIsPredictionOpen}
          entries={entries}
        />

        <CameraEntryDialog
          isOpen={isCameraOpen}
          setIsOpen={setIsCameraOpen}
          onCapture={handleCameraCapture}
        />

        <footer className="text-center p-4 text-sm text-muted-foreground no-print">
          Vindyaa Aqua Services
        </footer>
      </SidebarInset>
    </SidebarProvider>
  );
}
