
"use client";

import { useState, useEffect } from 'react';
import type { Vendor } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal, Trash2, PlusCircle, Edit, CalendarIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover';
import { Calendar } from './ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';


interface VendorManagementProps {
  vendors: Vendor[];
  setVendors: React.Dispatch<React.SetStateAction<Vendor[]>>;
}

export default function VendorManagement({ vendors, setVendors }: VendorManagementProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [vendorName, setVendorName] = useState('');
  const [dateOfJoining, setDateOfJoining] = useState<Date | undefined>(new Date());
  const [phoneNumber, setPhoneNumber] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    if (editingVendor) {
      setVendorName(editingVendor.name);
      setDateOfJoining(editingVendor.dateOfJoining);
      setPhoneNumber(editingVendor.phoneNumber);
      setContactPerson(editingVendor.contactPerson);
      setVehicleNumber(editingVendor.vehicleNumber);
    } else {
      setVendorName('');
      setDateOfJoining(new Date());
      setPhoneNumber('');
      setContactPerson('');
      setVehicleNumber('');
    }
  }, [editingVendor, isFormOpen]);
  
  const handleOpenForm = (vendor: Vendor | null) => {
    setEditingVendor(vendor);
    setIsFormOpen(true);
  }

  const handleFormSubmit = () => {
    if (!vendorName.trim()) {
      toast({ variant: "destructive", title: "Error", description: "Vendor name cannot be empty." });
      return;
    }
    if (!dateOfJoining) {
      toast({ variant: "destructive", title: "Error", description: "Date of joining is required." });
      return;
    }
    
    if (editingVendor) {
       setVendors(vendors.map(v => v.id === editingVendor.id ? { ...editingVendor, name: vendorName, dateOfJoining, phoneNumber, contactPerson, vehicleNumber } : v));
       toast({ title: "Success", description: "Vendor details updated." });
    } else {
        const newVendor: Vendor = {
          id: `vendor-${Date.now()}`,
          name: vendorName.trim(),
          dateOfJoining: dateOfJoining,
          phoneNumber: phoneNumber,
          contactPerson: contactPerson,
          vehicleNumber: vehicleNumber,
        };
        setVendors(prev => [...prev, newVendor]);
        toast({ title: "Success", description: "New vendor added." });
    }
    
    setIsFormOpen(false);
    setEditingVendor(null);
  };

  const handleDeleteVendor = (id: string) => {
    setVendors(vendors.filter(v => v.id !== id));
    toast({ title: "Success", description: "Vendor removed." });
  };
  
  const sortedVendors = [...vendors].sort((a,b) => a.name.localeCompare(b.name));

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle>Vendor List</CardTitle>
              <CardDescription>Manage your list of approved vendors.</CardDescription>
            </div>
            <Button onClick={() => handleOpenForm(null)}>
              <PlusCircle className="mr-2 h-4 w-4" />
              Add Vendor
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Vendor Name</TableHead>
                <TableHead>Vehicle Number</TableHead>
                <TableHead>Date of Joining</TableHead>
                <TableHead>Phone Number</TableHead>
                <TableHead>Contact Person</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedVendors.map((vendor) => (
                <TableRow key={vendor.id}>
                  <TableCell className="font-medium">{vendor.name}</TableCell>
                  <TableCell>{vendor.vehicleNumber}</TableCell>
                  <TableCell>{vendor.dateOfJoining.toLocaleDateString()}</TableCell>
                  <TableCell>{vendor.phoneNumber}</TableCell>
                  <TableCell>{vendor.contactPerson}</TableCell>
                  <TableCell className="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => handleOpenForm(vendor)}><Edit className="mr-2 h-4 w-4"/> Edit</DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDeleteVendor(vendor.id)} className="text-red-600">
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingVendor ? 'Edit Vendor' : 'Add New Vendor'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="vendor-name">Vendor Name</Label>
              <Input
                id="vendor-name"
                value={vendorName}
                onChange={(e) => setVendorName(e.target.value)}
                placeholder="e.g., Reliable Water Suppliers"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="vehicle-number">Vehicle Number</Label>
              <Input
                id="vehicle-number"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="e.g., KA-01-AB-1234"
              />
            </div>
             <div className="space-y-2">
              <Label htmlFor="date-of-joining">Date of Joining</Label>
              <Popover>
                  <PopoverTrigger asChild>
                      <Button
                        variant={"outline"}
                        className={cn(
                            "w-full justify-start text-left font-normal",
                            !dateOfJoining && "text-muted-foreground"
                        )}
                        >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateOfJoining ? format(dateOfJoining, "PPP") : <span>Pick a date</span>}
                        </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                        mode="single"
                        selected={dateOfJoining}
                        onSelect={setDateOfJoining}
                        initialFocus
                    />
                  </PopoverContent>
              </Popover>
            </div>
             <div className="space-y-2">
              <Label htmlFor="phone-number">Phone Number</Label>
              <Input
                id="phone-number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g., 9876543210"
              />
            </div>
             <div className="space-y-2">
              <Label htmlFor="contact-person">Contact Person Name</Label>
              <Input
                id="contact-person"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="e.g., Mr. Smith"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsFormOpen(false)}>Cancel</Button>
            <Button type="button" onClick={handleFormSubmit}>Save Vendor</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
