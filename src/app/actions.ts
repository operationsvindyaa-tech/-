"use server";
import { readVehiclePlate } from "@/ai/flows/read-vehicle-plate";
import type { Entry } from "@/lib/types";


export async function runOcr(photoDataUri: string) {
    try {
        const result = await readVehiclePlate({ photoDataUri });
        return { success: true, data: result.vehicleNumber };
    } catch (error) {
        console.error("OCR Error:", error);
        return { success: false, error: 'An unexpected error occurred while reading the vehicle plate.' };
    }
}
