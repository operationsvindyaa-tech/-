'use server';

/**
 * @fileOverview An AI agent for reading vehicle license plates from images.
 *
 * - readVehiclePlate - A function that extracts text from an image of a vehicle plate.
 * - ReadVehiclePlateInput - The input type for the readVehiclePlate function.
 * - ReadVehiclePlateOutput - The return type for the readVehiclePlate function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ReadVehiclePlateInputSchema = z.object({
  photoDataUri: z
    .string()
    .describe(
      "A photo of a vehicle's license plate, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type ReadVehiclePlateInput = z.infer<typeof ReadVehiclePlateInputSchema>;

const ReadVehiclePlateOutputSchema = z.object({
  vehicleNumber: z.string().describe('The license plate number extracted from the photo.'),
});
export type ReadVehiclePlateOutput = z.infer<typeof ReadVehiclePlateOutputSchema>;

export async function readVehiclePlate(input: ReadVehiclePlateInput): Promise<ReadVehiclePlateOutput> {
  return readVehiclePlateFlow(input);
}

const prompt = ai.definePrompt({
  name: 'readVehiclePlatePrompt',
  input: {schema: ReadVehiclePlateInputSchema},
  output: {schema: ReadVehiclePlateOutputSchema},
  prompt: `You are an expert Optical Character Recognition (OCR) system. Your task is to extract the vehicle license plate number from the provided image.

  Analyze the image and return only the license plate number.
  
  Photo: {{media url=photoDataUri}}`,
});

const readVehiclePlateFlow = ai.defineFlow(
  {
    name: 'readVehiclePlateFlow',
    inputSchema: ReadVehiclePlateInputSchema,
    outputSchema: ReadVehiclePlateOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
