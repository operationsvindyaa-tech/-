
"use client"

import { useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { format, subDays } from "date-fns"
import type { Entry, Expense } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from "./ui/table"
import { ScrollArea } from "./ui/scroll-area"

interface DashboardProps {
  entries: Entry[]
  expenses: Expense[]
  setActivePage: (page: string) => void;
}

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount);
};


export default function Dashboard({ entries, expenses, setActivePage }: DashboardProps) {
  const [selectedVendor, setSelectedVendor] = useState<string>('all');
  const vendorNames = useMemo(() => ['all', ...Array.from(new Set(entries.map(e => e.vendorName)))], [entries]);

  const { 
    dailyLoadsData, 
    vendorLoadData, 
    totalRevenue,
    totalLoads,
    totalExpenses,
    netProfit
  } = useMemo(() => {
    const filteredEntries = selectedVendor === 'all' 
        ? entries 
        : entries.filter(e => e.vendorName === selectedVendor);

    const today = new Date();
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(today, i)).reverse();

    const dailyLoads = last7Days.map(day => {
      const dateStr = format(day, "MMM d");
      const totalLoads = filteredEntries
        .filter(entry => format(entry.date, "yyyy-MM-dd") === format(day, "yyyy-MM-dd"))
        .reduce((sum, entry) => sum + entry.loadNumbers, 0);
      return { date: dateStr, loads: totalLoads };
    });

    const vendorLoads = filteredEntries.reduce((acc, entry) => {
      const vendorName = entry.vendorName;
      if (!acc[vendorName]) {
        acc[vendorName] = 0;
      }
      acc[vendorName] += entry.loadNumbers;
      return acc;
    }, {} as Record<string, number>);

    const vendorData = Object.entries(vendorLoads)
        .map(([name, value]) => ({ name, value }))
        .sort((a,b) => b.value - a.value);
    
    const rev = filteredEntries.reduce((sum, entry) => sum + (entry.amountReceived || 0), 0);
    const loads = filteredEntries.reduce((sum, entry) => sum + entry.loadNumbers, 0);
    const cost = filteredEntries.reduce((sum, entry) => sum + (entry.loadNumbers * entry.costPerLoad), 0);
    
    // Expenses are not tied to a vendor, so they are only filtered out if a vendor is selected
    const expenseTotal = selectedVendor === 'all' ? expenses.reduce((sum, exp) => sum + exp.amount, 0) : 0;

    return { 
        dailyLoadsData: dailyLoads, 
        vendorLoadData: vendorData, 
        totalRevenue: rev,
        totalLoads: loads,
        totalExpenses: expenseTotal,
        netProfit: rev - cost - expenseTotal
    };
  }, [entries, expenses, selectedVendor]);


  return (
    <div className="space-y-6">
        <div className="flex justify-end">
            <Select value={selectedVendor} onValueChange={setSelectedVendor}>
                <SelectTrigger className="w-[280px]">
                    <SelectValue placeholder="Select a vendor" />
                </SelectTrigger>
                <SelectContent>
                    {vendorNames.map(vendor => (
                        <SelectItem key={vendor} value={vendor}>
                            {vendor === 'all' ? 'All Vendors' : vendor}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setActivePage('accounts')}>
                <CardHeader>
                    <CardTitle className="text-primary">Total Revenue</CardTitle>
                    <CardDescription>Total amount received from sales.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-3xl font-bold">{formatCurrency(totalRevenue)}</p>
                </CardContent>
            </Card>
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setActivePage('daily-log')}>
                <CardHeader>
                    <CardTitle className="text-primary">Total Loads Supplied</CardTitle>
                    <CardDescription>Total number of water loads delivered.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-3xl font-bold">{totalLoads.toLocaleString()}</p>
                </CardContent>
            </Card>
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setActivePage('daily-expenses')}>
                <CardHeader>
                    <CardTitle className="text-primary">Total Expenses</CardTitle>
                    <CardDescription>Total operational business expenses.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-3xl font-bold">{formatCurrency(totalExpenses)}</p>
                </CardContent>
            </Card>
            <Card className="cursor-pointer hover:bg-muted/50 transition-colors" onClick={() => setActivePage('accounts')}>
                <CardHeader>
                    <CardTitle className="text-primary">Net Profit</CardTitle>
                    <CardDescription>Revenue minus costs and expenses.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className={`text-3xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(netProfit)}</p>
                </CardContent>
            </Card>
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
            <Card>
                <CardHeader>
                <CardTitle>Last 7 Days - Daily Loads</CardTitle>
                <CardDescription>Total water loads supplied each day over the past week.</CardDescription>
                </CardHeader>
                <CardContent>
                <ChartContainer config={{}} className="h-[300px] w-full">
                    <ResponsiveContainer>
                    <BarChart data={dailyLoadsData}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} />
                        <YAxis />
                        <Tooltip content={<ChartTooltipContent />} />
                        <Bar dataKey="loads" fill="hsl(var(--primary))" radius={4} />
                    </BarChart>
                    </ResponsiveContainer>
                </ChartContainer>
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                <CardTitle>Loads by Vendor</CardTitle>
                 <CardDescription>Total loads supplied by each vendor.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-[300px]">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Vendor Name</TableHead>
                                    <TableHead className="text-right">Total Loads</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {vendorLoadData.map((vendor) => (
                                    <TableRow key={vendor.name}>
                                        <TableCell className="font-medium">{vendor.name}</TableCell>
                                        <TableCell className="text-right">{vendor.value.toLocaleString()}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                            <TableFooter>
                                <TableRow>
                                    <TableHead>Total</TableHead>
                                    <TableHead className="text-right font-bold">
                                        {totalLoads.toLocaleString()}
                                    </TableHead>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
    </div>
  )
}

    
