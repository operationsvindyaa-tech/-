
"use client";

import { useMemo } from 'react';
import type { Entry } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { ChartContainer, ChartTooltipContent } from '@/components/ui/chart';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';

interface AccountingProps {
    entries: Entry[];
}

const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount);
};

export default function Accounting({ entries }: AccountingProps) {

    const { 
        totalRevenue,
        totalCost,
        netProfit,
        accountsReceivable,
        recentTransactions,
        monthlyPerformance,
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
        
        const recent = [...entries]
            .sort((a, b) => b.date.getTime() - a.date.getTime())
            .slice(0, 5);

        const last6Months = Array.from({ length: 6 }, (_, i) => subMonths(new Date(), i)).reverse();
        const monthlyData = last6Months.map(monthDate => {
            const start = startOfMonth(monthDate);
            const end = endOfMonth(monthDate);
            
            const monthEntries = entries.filter(e => e.date >= start && e.date <= end);
            
            const revenue = monthEntries.reduce((sum, entry) => sum + (entry.amountReceived || 0), 0);
            const cost = monthEntries.reduce((sum, entry) => sum + (entry.loadNumbers * entry.costPerLoad), 0);

            return {
                name: format(monthDate, 'MMM'),
                revenue,
                cost,
                profit: revenue - cost
            };
        });

        return {
            totalRevenue: revenue,
            totalCost: cost,
            netProfit: profit,
            accountsReceivable: receivable,
            recentTransactions: recent,
            monthlyPerformance: monthlyData
        };
    }, [entries]);

    const getStatusBadgeVariant = (status: string) => {
        switch (status) {
          case "Paid": return "default";
          case "Unpaid": return "destructive";
          case "Partially Paid": return "secondary";
          default: return "outline";
        }
    };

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

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Monthly Performance (Last 6 Months)</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ChartContainer config={{}} className="h-[300px] w-full">
                            <ResponsiveContainer>
                                <BarChart data={monthlyPerformance}>
                                    <CartesianGrid vertical={false} />
                                    <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
                                    <YAxis />
                                    <Tooltip content={<ChartTooltipContent />} />
                                    <Bar dataKey="revenue" fill="hsl(var(--primary))" radius={4} />
                                    <Bar dataKey="cost" fill="hsl(var(--destructive))" radius={4} />
                                    <Bar dataKey="profit" fill="hsl(var(--accent))" radius={4} />
                                </BarChart>
                            </ResponsiveContainer>
                        </ChartContainer>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Recent Transactions</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Vendor</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentTransactions.map(entry => (
                                    <TableRow key={entry.id}>
                                        <TableCell className="font-medium">{entry.vendorName}</TableCell>
                                        <TableCell>{entry.date.toLocaleDateString()}</TableCell>
                                        <TableCell className="text-right">{formatCurrency(entry.loadNumbers * entry.costPerLoad)}</TableCell>
                                        <TableCell>
                                            <Badge variant={getStatusBadgeVariant(entry.paymentStatus)}>{entry.paymentStatus}</Badge>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
    