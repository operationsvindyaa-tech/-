
"use client";

import { useState, useMemo } from "react";
import type { Entry, EntryFormValues } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, Droplets, PlusCircle, LayoutDashboard, Book, CircleDollarSign } from "lucide-react";
import Dashboard from "@/components/dashboard";
import DataTable from "@/components/data-table";
import EntryForm from "@/components/entry-form";
import PredictDeliveryDialog from "@/components/predict-delivery-dialog";
import { Sidebar, SidebarContent, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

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

export default function Home() {
  const [entries, setEntries] = useState<Entry[]>(initialEntries);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isPredictionOpen, setIsPredictionOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<Entry | null>(null);
  const [activePage, setActivePage] = useState("dashboard");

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

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center space-x-2 px-2">
            <Droplets className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-foreground">AquaTrack</h1>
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
              <SidebarMenuButton tooltip="Accounting" isActive={activePage === 'accounting'} onClick={() => setActivePage('accounting')}>
                <CircleDollarSign />
                <span>Accounting</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm border-b">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between h-16">
              <div className="flex items-center space-x-2">
                <SidebarTrigger className="md:hidden" />
                <h1 className="text-2xl font-bold text-foreground">
                  {activePage === 'dashboard' && 'Dashboard'}
                  {activePage === 'daily-log' && 'Daily Log'}
                  {activePage === 'accounting' && 'Accounting'}
                </h1>
              </div>
              <div className="flex items-center space-x-2">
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
          {activePage === 'dashboard' && <Dashboard entries={entries} />}
          
          {(activePage === 'daily-log' || activePage === 'accounting') && (
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle>
                  {activePage === 'daily-log' && 'Daily Log Entries'}
                  {activePage === 'accounting' && 'Accounting Entries'}
                </CardTitle>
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

          {activePage === 'accounting' && (
             <Card>
                <CardHeader><CardTitle>Accounting Summary</CardTitle></CardHeader>
                <CardContent><p>Accounting details will be displayed here.</p></CardContent>
            </Card>
          )}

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

        <footer className="text-center p-4 text-sm text-muted-foreground">
          Vindyaa Aqua Services
        </footer>
      </SidebarInset>
    </SidebarProvider>
  );
}
