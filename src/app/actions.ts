"use server";
import { predictDelivery } from "@/ai/flows/predict-delivery";
import { readVehiclePlate } from "@/ai/flows/read-vehicle-plate";
import type { Entry } from "@/lib/types";

export async function runPrediction(entries: Entry[], forecastDays: number) {
  try {
    const historicalData = entries
      .sort((a, b) => a.date.getTime() - b.date.getTime()) // Sort chronologically
      .map(e => `Date: ${e.date.toISOString().split('T')[0]}, Vendor: ${e.vendorName}, Loads: ${e.loadNumbers}, Timings: "${e.timings}"`)
      .join('\n');
    
    if (!historicalData) {
      return { success: false, error: "No historical data available to make a prediction." };
    }
    
    const result = await predictDelivery({ historicalData, forecastDays: Number(forecastDays) });
    return { success: true, data: result.forecast };
  } catch (error) {
    console.error("Prediction Error:", error);
    return { success: false, error: 'An unexpected error occurred while generating the prediction.' };
  }
}

export async function runOcr(photoDataUri: string) {
    try {
        const result = await readVehiclePlate({ photoDataUri });
        return { success: true, data: result.vehicleNumber };
    } catch (error) {
        console.error("OCR Error:", error);
        return { success: false, error: 'An unexpected error occurred while reading the vehicle plate.' };
    }
}
