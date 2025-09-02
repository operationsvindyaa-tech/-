
export type PaymentStatus = "Paid" | "Unpaid" | "Partially Paid";

export interface Entry {
  id: string;
  vendorName: string;
  date: Date;
  loadNumbers: number;
  costPerLoad: number;
  paymentStatus: PaymentStatus;
  paymentReceivedDate?: Date;
  amountReceived?: number;
  timings: string;
  vehicleNumber?: string;
}

export interface EntryFormValues {
  vendorName: string;
  date: Date;
  loadNumbers: number;
  costPerLoad: number;
  paymentStatus: PaymentStatus;
  paymentReceivedDate?: Date;
  amountReceived?: number;
  timings: string;
  vehicleNumber?: string;
}

export type ExpenseCategory = "Rent" | "Electricity" | "Salaries" | "Maintenance" | "Office Supplies" | "Other";

export interface Expense {
  id: string;
  date: Date;
  category: ExpenseCategory;
  description: string;
  amount: number;
}

export interface ExpenseFormValues {
  date: Date;
  category: ExpenseCategory;
  description: string;
  amount: number;
}

export interface Vendor {
  id: string;
  name: string;
  dateOfJoining: Date;
  phoneNumber: string;
  contactPerson: string;
  vehicleNumbers: string[];
  username: string;
  password?: string; // Made optional for existing data, but required for new vendors
}

export interface Template {
  id: string;
  name: string;
  content: string;
}
    
