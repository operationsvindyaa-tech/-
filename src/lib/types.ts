export type PaymentStatus = "Paid" | "Unpaid" | "Partially Paid";

export interface Entry {
  id: string;
  partyName: string;
  date: Date;
  loadNumbers: number;
  costPerLoad: number;
  paymentStatus: PaymentStatus;
  paymentReceivedDate?: Date;
  amountReceived?: number;
  timings: string;
}

export interface EntryFormValues {
  partyName: string;
  date: Date;
  loadNumbers: number;
  costPerLoad: number;
  paymentStatus: PaymentStatus;
  paymentReceivedDate?: Date;
  amountReceived?: number;
  timings: string;
}
