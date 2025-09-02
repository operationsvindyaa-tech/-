
"use client";

import { useMemo, useState } from "react";
import type { Entry, PaymentStatus } from "@/lib/types";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ArrowUpDown, Edit, MoreHorizontal, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface DataTableProps {
  entries: Entry[];
  onEdit: (entry: Entry) => void;
  onDelete: (id: string) => void;
}

type SortKey = keyof Entry | null;

export default function DataTable({ entries, onEdit, onDelete }: DataTableProps) {
  const [filterVendor, setFilterVendor] = useState("");
  const [filterStatus, setFilterStatus] = useState<PaymentStatus | "all">("all");
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const sortedAndFilteredEntries = useMemo(() => {
    let result = [...entries];

    if (filterVendor) {
      result = result.filter(e => e.vendorName.toLowerCase().includes(filterVendor.toLowerCase()));
    }

    if (filterStatus !== "all") {
      result = result.filter(e => e.paymentStatus === filterStatus);
    }
    
    if (sortKey) {
      result.sort((a, b) => {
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
    }

    return result;
  }, [entries, filterVendor, filterStatus, sortKey, sortDirection]);

  const getStatusBadgeVariant = (status: PaymentStatus) => {
    switch (status) {
      case "Paid":
        return "default";
      case "Unpaid":
        return "destructive";
      case "Partially Paid":
        return "secondary";
    }
  };
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 0 }).format(amount);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Input
          placeholder="Filter by vendor name..."
          value={filterVendor}
          onChange={(e) => setFilterVendor(e.target.value)}
          className="max-w-sm"
        />
        <Select value={filterStatus} onValueChange={(value: PaymentStatus | "all") => setFilterStatus(value)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="Paid">Paid</SelectItem>
            <SelectItem value="Unpaid">Unpaid</SelectItem>
            <SelectItem value="Partially Paid">Partially Paid</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="rounded-md border">
        <TooltipProvider>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <Button variant="ghost" onClick={() => handleSort('date')}>
                    Date <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>
                  <Button variant="ghost" onClick={() => handleSort('vendorName')}>
                    Vendor Name <ArrowUpDown className="ml-2 h-4 w-4" />
                  </Button>
                </TableHead>
                <TableHead>Vehicle No.</TableHead>
                <TableHead className="text-right">Loads</TableHead>
                <TableHead className="text-right">Cost/Load</TableHead>
                <TableHead className="text-right">Total Cost</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amt. Recd.</TableHead>
                <TableHead>Payment Date</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedAndFilteredEntries.map((entry) => (
                <TableRow key={entry.id}>
                  <TableCell>{entry.date.toLocaleDateString()}</TableCell>
                  <TableCell className="font-medium">{entry.vendorName}</TableCell>
                  <TableCell>{entry.vehicleNumber || 'N/A'}</TableCell>
                  <TableCell className="text-right">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="cursor-pointer underline decoration-dotted">{entry.loadNumbers}</span>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="font-semibold">Load Timings:</p>
                        <ul className="list-disc pl-4">
                          {entry.timings.split(',').map((t, i) => <li key={i}>{t.trim()}</li>)}
                        </ul>
                      </TooltipContent>
                    </Tooltip>
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(entry.costPerLoad)}</TableCell>
                  <TableCell className="text-right font-semibold">
                    {formatCurrency(entry.loadNumbers * entry.costPerLoad)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(entry.paymentStatus)}>{entry.paymentStatus}</Badge>
                  </TableCell>
                  <TableCell className="text-right">{entry.amountReceived ? formatCurrency(entry.amountReceived) : 'N/A'}</TableCell>
                  <TableCell>{entry.paymentReceivedDate ? entry.paymentReceivedDate.toLocaleDateString() : 'N/A'}</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => onEdit(entry)}><Edit className="mr-2 h-4 w-4"/> Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => onDelete(entry.id)} className="text-red-600"><Trash2 className="mr-2 h-4 w-4" /> Delete</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TooltipProvider>
      </div>
    </div>
  );
}
