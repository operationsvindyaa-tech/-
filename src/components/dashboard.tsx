"use client"

import { useMemo } from "react"
import { Bar, BarChart, CartesianGrid, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend, Cell } from "recharts"
import { format, subDays } from "date-fns"
import type { Entry } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ChartContainer, ChartTooltipContent } from "@/components/ui/chart"

interface DashboardProps {
  entries: Entry[]
}

const COLORS = {
  Paid: "hsl(var(--accent))",
  Unpaid: "hsl(var(--destructive))",
  "Partially Paid": "hsl(var(--chart-1))",
};

export default function Dashboard({ entries }: DashboardProps) {

  const { dailyLoadsData, paymentStatusData, totalRevenue } = useMemo(() => {
    const today = new Date();
    const last7Days = Array.from({ length: 7 }, (_, i) => subDays(today, i)).reverse();

    const dailyLoads = last7Days.map(day => {
      const dateStr = format(day, "MMM d");
      const totalLoads = entries
        .filter(entry => format(entry.date, "yyyy-MM-dd") === format(day, "yyyy-MM-dd"))
        .reduce((sum, entry) => sum + entry.loadNumbers, 0);
      return { date: dateStr, loads: totalLoads };
    });

    const paymentStatusCounts = entries.reduce((acc, entry) => {
      acc[entry.paymentStatus] = (acc[entry.paymentStatus] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const paymentData = Object.entries(paymentStatusCounts).map(([name, value]) => ({ name, value }));
    
    const totalRev = entries.reduce((sum, entry) => sum + (entry.amountReceived || 0), 0);

    return { dailyLoadsData: dailyLoads, paymentStatusData: paymentData, totalRevenue: totalRev };
  }, [entries]);


  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Last 7 Days - Daily Loads</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={{}} className="h-[250px] w-full">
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
          <CardTitle>Payment Status</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={{}} className="h-[250px] w-full">
            <ResponsiveContainer>
              <PieChart>
                <Tooltip content={<ChartTooltipContent />} />
                <Pie data={paymentStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                  {paymentStatusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                  ))}
                </Pie>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Total Revenue</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[250px]">
          <p className="text-4xl font-bold">
            {new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(totalRevenue)}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
