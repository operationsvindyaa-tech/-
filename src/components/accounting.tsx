
"use client";

import { useMemo, useState } from 'react';
import type { Entry, Expense } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { format, subMonths, startOfMonth, endOfMonth, eachMonthOfInterval, startOfDay } from 'date-fns';
import { DateRange } from 'react-day-picker';
import { Button } from './ui/button';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { ArrowUpDown, Calendar as CalendarIcon, PieChartIcon } from 'lucide-react';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';
import { ScrollArea } from './ui/scroll-area';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { ChartContainer, ChartTooltipContent } from './ui/chart';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';

interface AccountingProps {
    entries: Entry[];
    expenses: Expense[];
}

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount);
};

type VendorSummaryItem = {
    name: string;
    totalCost: number;
    amountPaid: number;
    balance: number;
};
type VendorSortKey = keyof VendorSummaryItem;

const PIVOT_CHART_COLORS = {
  Paid: "hsl(var(--chart-2))",
  Unpaid: "hsl(var(--destructive))",
  "Partially Paid": "hsl(var(--chart-4))",
};


export default function Accounting({ entries, expenses }: AccountingProps) {
    const defaultDateRange: DateRange = {
        from: startOfMonth(subMonths(new Date(), 5)),
        to: new Date(),
    };
    const [date, setDate] = useState<DateRange | undefined>(defaultDateRange);
    const [sortKey, setSortKey] = useState<VendorSortKey>('name');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
    const [selectedVendor, setSelectedVendor] = useState<string>('all');

    const vendorNames = useMemo(() => ['all', ...Array.from(new Set(entries.map(e => e.vendorName)))], [entries]);

    const handleSort = (key: VendorSortKey) => {
        if (sortKey === key) {
            setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortDirection('asc');
        }
    };

    const { 
        totalRevenue,
        totalCost,
        netProfit,
        accountsReceivable,
        monthlyPerformance,
        vendorSummary,
        pivotData,
        pivotChartData,
        pnlStatement
    } = useMemo(() => {
        const revenue = entries.reduce((sum, entry) => sum + (entry.amountReceived || 0), 0);
        const cost = entries.reduce((sum, entry) => sum + (entry.loadNumbers * entry.costPerLoad), 0);
        const profit = revenue - cost;
        
        const receivable = entries
            .filter(e => e.paymentStatus !== 'Paid')
            .reduce((sum, e) => {
                const total = e.loadNumbers * e.costPerLoad;
                const received = e.amountReceived || 0;
                return sum + (total - received);
            }, 0);
        
        const filterByDateRange = (item: Entry | Expense) => {
             if (!date?.from) return true;
            const itemDate = startOfDay(item.date);
            const fromDate = startOfDay(date.from);
            const toDate = date.to ? startOfDay(date.to) : new Date();
            return itemDate >= fromDate && itemDate <= toDate;
        }

        const filteredEntries = entries.filter(filterByDateRange);
        const filteredExpenses = expenses.filter(filterByDateRange);

        const monthIntervals = date?.from && date?.to ? eachMonthOfInterval({ start: date.from, end: date.to }) : [];

        const monthlyData = monthIntervals.map(monthDate => {
            const start = startOfMonth(monthDate);
            const end = endOfMonth(monthDate);

            const monthEntries = filteredEntries.filter(e => e.date >= start && e.date <= end);

            const revenue = monthEntries.reduce((sum, entry) => sum + (entry.amountReceived || 0), 0);
            const cost = monthEntries.reduce((sum, entry) => sum + (entry.loadNumbers * entry.costPerLoad), 0);

            return {
                name: format(monthDate, 'MMM yyyy'),
                revenue,
                cost,
                profit: revenue - cost
            };
        });
        
        const vendors = entries.reduce((acc, entry) => {
            const vendorName = entry.vendorName;
            if (!acc[vendorName]) {
                acc[vendorName] = { totalCost: 0, amountPaid: 0 };
            }
            acc[vendorName].totalCost += entry.loadNumbers * entry.costPerLoad;
            acc[vendorName].amountPaid += entry.amountReceived || 0;
            return acc;
        }, {} as Record<string, { totalCost: number, amountPaid: number }>);

        const summary: VendorSummaryItem[] = Object.entries(vendors).map(([name, data]) => ({
            name,
            totalCost: data.totalCost,
            amountPaid: data.amountPaid,
            balance: data.totalCost - data.amountPaid,
        }));

        summary.sort((a, b) => {
            const aValue = a[sortKey];
            const bValue = b[sortKey];

            let comparison = 0;
            if (aValue > bValue) {
                comparison = 1;
            } else if (aValue < bValue) {
                comparison = -1;
            }

            return sortDirection === 'desc' ? comparison * -1 : comparison;
        });

        const pivotEntries = selectedVendor === 'all' 
            ? entries 
            : entries.filter(e => e.vendorName === selectedVendor);

        const pivotDataByStatus = pivotEntries.reduce((acc, entry) => {
            const status = entry.paymentStatus;
            if(!acc[status]) {
                acc[status] = { totalCost: 0, totalLoads: 0 };
            }
            acc[status].totalCost += entry.loadNumbers * entry.costPerLoad;
            acc[status].totalLoads += entry.loadNumbers;
            return acc;
        }, {} as Record<string, { totalCost: number, totalLoads: number }>);

        const calculatedPivotData = {
            totalCost: pivotEntries.reduce((sum, e) => sum + (e.loadNumbers * e.costPerLoad), 0),
            fullyPaidCost: pivotDataByStatus['Paid']?.totalCost || 0,
            partiallyPaidCost: pivotDataByStatus['Partially Paid']?.totalCost || 0,
            unpaidCost: pivotDataByStatus['Unpaid']?.totalCost || 0,

            totalLoadNumbers: pivotEntries.reduce((sum, e) => sum + e.loadNumbers, 0),
            fullyPaidLoads: pivotDataByStatus['Paid']?.totalLoads || 0,
            partiallyPaidLoads: pivotDataByStatus['Partially Paid']?.totalLoads || 0,
            unpaidLoads: pivotDataByStatus['Unpaid']?.totalLoads || 0,
        };
        
        const pnlRevenue = filteredEntries.reduce((sum, entry) => sum + (entry.loadNumbers * entry.costPerLoad), 0);
        const pnlExpenses = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
        const pnlNetProfit = pnlRevenue - pnlExpenses;


        return {
            totalRevenue: revenue,
            totalCost: cost,
            netProfit: profit,
            accountsReceivable: receivable,
            monthlyPerformance: monthlyData,
            vendorSummary: summary,
            pivotData: calculatedPivotData,
            pivotChartData: Object.entries(pivotDataByStatus).map(([name, value]) => ({ name, value: value.totalCost })),
            pnlStatement: { revenue: pnlRevenue, expenses: pnlExpenses, netProfit: pnlNetProfit },
        };
    }, [entries, expenses, date, sortKey, sortDirection, selectedVendor]);

    const summaryTotals = useMemo(() => {
        return {
            totalCost: vendorSummary.reduce((sum, v) => sum + v.totalCost, 0),
            amountPaid: vendorSummary.reduce((sum, v) => sum + v.amountPaid, 0),
            balance: vendorSummary.reduce((sum, v) => sum + v.balance, 0),
        }
    }, [vendorSummary]);
    
    const monthlyTotals = useMemo(() => {
        return {
            revenue: monthlyPerformance.reduce((sum, m) => sum + m.revenue, 0),
            cost: monthlyPerformance.reduce((sum, m) => sum + m.cost, 0),
            profit: monthlyPerformance.reduce((sum, m) => sum + m.profit, 0),
        }
    }, [monthlyPerformance]);

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Total Revenue</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">{formatCurrency(totalRevenue)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Total Cost</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">{formatCurrency(totalCost)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Net Profit</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className={`text-3xl font-bold ${netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(netProfit)}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Accounts Receivable</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-3xl font-bold">{formatCurrency(accountsReceivable)}</p>
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Pivot Summary</CardTitle>
                        <CardDescription>A high-level overview of operational and financial metrics.</CardDescription>
                    </div>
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
                </CardHeader>
                <CardContent>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        {/* Costs Column */}
                        <div className="space-y-4">
                            <h3 className="font-semibold text-lg">Cost Breakdown</h3>
                            <Card className="bg-muted/50">
                                <CardHeader className='pb-2'><CardTitle className="text-base font-normal">Total Cost</CardTitle></CardHeader>
                                <CardContent><p className="text-2xl font-bold">{formatCurrency(pivotData.totalCost)}</p></CardContent>
                            </Card>
                            <Card className="bg-muted/50">
                                <CardHeader className='pb-2'><CardTitle className="text-base font-normal">Fully Paid Cost</CardTitle></CardHeader>
                                <CardContent><p className="text-2xl font-bold text-green-600">{formatCurrency(pivotData.fullyPaidCost)}</p></CardContent>
                            </Card>
                            <Card className="bg-muted/50">
                                <CardHeader className='pb-2'><CardTitle className="text-base font-normal">Partially Paid Cost</CardTitle></CardHeader>
                                <CardContent><p className="text-2xl font-bold">{formatCurrency(pivotData.partiallyPaidCost)}</p></CardContent>
                            </Card>
                             <Card className="bg-muted/50">
                                <CardHeader className='pb-2'><CardTitle className="text-base font-normal">Unpaid Cost</CardTitle></CardHeader>
                                <CardContent><p className="text-2xl font-bold text-destructive">{formatCurrency(pivotData.unpaidCost)}</p></CardContent>
                            </Card>
                        </div>
                        
                        {/* Loads Column */}
                        <div className="space-y-4">
                            <h3 className="font-semibold text-lg">Load Breakdown</h3>
                            <Card className="bg-muted/50">
                                <CardHeader className='pb-2'><CardTitle className="text-base font-normal">Total Loads Supplied</CardTitle></CardHeader>
                                <CardContent><p className="text-2xl font-bold">{pivotData.totalLoadNumbers.toLocaleString()}</p></CardContent>
                            </Card>
                            <Card className="bg-muted/50">
                                <CardHeader className='pb-2'><CardTitle className="text-base font-normal">Fully Paid Loads</CardTitle></CardHeader>
                                <CardContent><p className="text-2xl font-bold text-green-600">{pivotData.fullyPaidLoads.toLocaleString()}</p></CardContent>
                            </Card>
                            <Card className="bg-muted/50">
                                <CardHeader className='pb-2'><CardTitle className="text-base font-normal">Partially Paid Loads</CardTitle></CardHeader>
                                <CardContent><p className="text-2xl font-bold">{pivotData.partiallyPaidLoads.toLocaleString()}</p></CardContent>
                            </Card>
                             <Card className="bg-muted/50">
                                <CardHeader className='pb-2'><CardTitle className="text-base font-normal">Unpaid Loads</CardTitle></CardHeader>
                                <CardContent><p className="text-2xl font-bold text-destructive">{pivotData.unpaidLoads.toLocaleString()}</p></CardContent>
                            </Card>
                        </div>

                         {/* Chart */}
                         <Card className="bg-muted/50 lg:col-span-2">
                             <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-lg font-medium">Cost by Payment Status</CardTitle>
                                <PieChartIcon className="h-5 w-5 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                               <ChartContainer config={{}} className="h-[340px] w-full">
                                    <ResponsiveContainer>
                                        <PieChart>
                                            <Tooltip
                                                cursor={false}
                                                content={<ChartTooltipContent hideLabel />}
                                            />
                                            <Pie data={pivotChartData} dataKey="value" nameKey="name" innerRadius={60} strokeWidth={5}>
                                                {pivotChartData.map((entry) => (
                                                <Cell key={entry.name} fill={PIVOT_CHART_COLORS[entry.name as keyof typeof PIVOT_CHART_COLORS]} />
                                                ))}
                                            </Pie>
                                            <Legend/>
                                        </PieChart>
                                    </ResponsiveContainer>
                                </ChartContainer>
                            </CardContent>
                        </Card>
                    </div>
                </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle>Vendor Payment Summary</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>
                                        <Button variant="ghost" onClick={() => handleSort('name')}>
                                            Vendor Name <ArrowUpDown className="ml-2 h-4 w-4" />
                                        </Button>
                                    </TableHead>
                                    <TableHead className="text-right">
                                        <Button variant="ghost" onClick={() => handleSort('totalCost')}>
                                            Total Cost <ArrowUpDown className="ml-2 h-4 w-4" />
                                        </Button>
                                    </TableHead>
                                    <TableHead className="text-right">
                                         <Button variant="ghost" onClick={() => handleSort('amountPaid')}>
                                            Amount Paid <ArrowUpDown className="ml-2 h-4 w-4" />
                                        </Button>
                                    </TableHead>
                                    <TableHead className="text-right">
                                        <Button variant="ghost" onClick={() => handleSort('balance')}>
                                            Balance Payment <ArrowUpDown className="ml-2 h-4 w-4" />
                                        </Button>
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {vendorSummary.map(vendor => (
                                    <TableRow key={vendor.name}>
                                        <TableCell className="font-medium">{vendor.name}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(vendor.totalCost)}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(vendor.amountPaid)}</TableCell>
                                        <TableCell className="text-right font-semibold">{formatCurrency(vendor.balance)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                            <TableFooter>
                                <TableRow>
                                    <TableHead>Totals</TableHead>
                                    <TableHead className="text-right">{formatCurrency(summaryTotals.totalCost)}</TableHead>
                                    <TableHead className="text-right">{formatCurrency(summaryTotals.amountPaid)}</TableHead>
                                    <TableHead className="text-right">{formatCurrency(summaryTotals.balance)}</TableHead>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <CardTitle>Monthly Performance</CardTitle>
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
                                <span>Pick a date</span>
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
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-[300px]">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Month</TableHead>
                                        <TableHead className="text-right">Revenue</TableHead>
                                        <TableHead className="text-right">Cost</TableHead>
                                        <TableHead className="text-right">Profit</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {monthlyPerformance.map(month => (
                                        <TableRow key={month.name}>
                                            <TableCell className="font-medium">{month.name}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(month.revenue)}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(month.cost)}</TableCell>
                                            <TableCell className={`text-right font-semibold ${month.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(month.profit)}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                                <TableFooter>
                                     <TableRow>
                                        <TableHead>Total</TableHead>
                                        <TableHead className="text-right">{formatCurrency(monthlyTotals.revenue)}</TableHead>
                                        <TableHead className="text-right">{formatCurrency(monthlyTotals.cost)}</TableHead>
                                        <TableHead className={`text-right ${monthlyTotals.profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>{formatCurrency(monthlyTotals.profit)}</TableHead>
                                    </TableRow>
                                </TableFooter>
                            </Table>
                        </ScrollArea>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Profit & Loss Statement</CardTitle>
                        <CardDescription>
                            Summary for the selected period.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableBody>
                                <TableRow>
                                    <TableCell className="font-medium">Total Revenue (from water sales)</TableCell>
                                    <TableCell className="text-right">{formatCurrency(pnlStatement.revenue)}</TableCell>
                                </TableRow>
                                <TableRow>
                                    <TableCell className="font-medium">Total Expenses</TableCell>
                                    <TableCell className="text-right text-destructive">-{formatCurrency(pnlStatement.expenses)}</TableCell>
                                </TableRow>
                            </TableBody>
                            <TableFooter>
                                <TableRow className="bg-muted/50">
                                    <TableHead>Net Profit</TableHead>
                                    <TableHead className={`text-right font-bold ${pnlStatement.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {formatCurrency(pnlStatement.netProfit)}
                                    </TableHead>
                                </TableRow>
                            </TableFooter>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
    
    

    