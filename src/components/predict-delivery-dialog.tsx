"use client";

import { useState, useTransition } from 'react';
import type { Entry } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { runPrediction } from '@/app/actions';
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

interface PredictDeliveryDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  entries: Entry[];
}

export default function PredictDeliveryDialog({ isOpen, setIsOpen, entries }: PredictDeliveryDialogProps) {
  const [forecastDays, setForecastDays] = useState(7);
  const [prediction, setPrediction] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  const handlePredict = () => {
    startTransition(async () => {
      setPrediction(null);
      const result = await runPrediction(entries, forecastDays);
      if (result.success) {
        setPrediction(result.data);
      } else {
        toast({
          variant: "destructive",
          title: "Prediction Failed",
          description: result.error,
        });
      }
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Predict Future Deliveries</DialogTitle>
          <DialogDescription>
            Use historical data to forecast water delivery amounts and times for the upcoming days.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="forecast-days">Days to Forecast</Label>
            <Input
              id="forecast-days"
              type="number"
              value={forecastDays}
              onChange={(e) => setForecastDays(parseInt(e.target.value, 10))}
              min="1"
              max="30"
            />
          </div>
          {prediction && (
            <div className="space-y-2">
                <Label>Prediction Result</Label>
                <ScrollArea className="h-48 w-full rounded-md border p-4">
                    <p className="text-sm whitespace-pre-wrap">{prediction}</p>
                </ScrollArea>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => setIsOpen(false)}>Close</Button>
          <Button type="button" onClick={handlePredict} disabled={isPending}>
            {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isPending ? 'Generating...' : 'Run Prediction'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
