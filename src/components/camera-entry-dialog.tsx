
"use client";

import { useState, useRef, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useToast } from "@/hooks/use-toast";
import { runOcr } from '@/app/actions';
import { Loader2, Camera, AlertTriangle } from 'lucide-react';
import { Alert, AlertTitle, AlertDescription } from './ui/alert';

interface CameraEntryDialogProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  onCapture: (vehicleNumber: string, capturedAt: Date) => void;
}

export default function CameraEntryDialog({ isOpen, setIsOpen, onCapture }: CameraEntryDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  const cleanupCameraStream = useCallback(() => {
    if (videoRef.current?.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    async function getCameraPermission() {
      if (!isOpen) {
        cleanupCameraStream();
        return;
      }

      setHasCameraPermission(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        console.error("Camera API not supported in this browser.");
        setHasCameraPermission(false);
         toast({
          variant: "destructive",
          title: "Unsupported Browser",
          description: "Your browser does not support camera access. Please use a different browser.",
        });
        return;
      }
      
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setHasCameraPermission(true);
      } catch (error) {
        console.error("Error accessing camera:", error);
        setHasCameraPermission(false);
        toast({
          variant: "destructive",
          title: "Camera Access Denied",
          description: "Please enable camera permissions in your browser settings to use this feature.",
        });
      }
    }

    getCameraPermission();

    return () => {
      cleanupCameraStream();
    }
  }, [isOpen, toast, cleanupCameraStream]);

  const handleCapture = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !hasCameraPermission) return;
    setIsProcessing(true);

    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext('2d');
    if (context) {
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUri = canvas.toDataURL('image/jpeg');
      
      const result = await runOcr(dataUri);

      if (result.success && result.data) {
        onCapture(result.data, new Date());
      } else {
        toast({
          variant: "destructive",
          title: "OCR Failed",
          description: result.error || "Could not read the vehicle plate. Please try again.",
        });
      }
    }
    setIsProcessing(false);
  }, [onCapture, toast, hasCameraPermission]);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Camera Entry</DialogTitle>
          <DialogDescription>
            Point your camera at the vehicle's license plate and capture the image.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="relative w-full aspect-video bg-muted rounded-md overflow-hidden flex items-center justify-center">
            <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline muted />
            <canvas ref={canvasRef} className="hidden" />
            {hasCameraPermission === false && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-destructive p-4">
                    <AlertTriangle className="h-12 w-12 mb-2" />
                    <p className="text-center font-semibold">Camera access is required to use this feature.</p>
                </div>
            )}
            {hasCameraPermission === null && (
                 <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                    <Loader2 className="h-8 w-8 animate-spin" />
                    <p>Requesting camera access...</p>
                </div>
            )}
          </div>
          {hasCameraPermission === false && (
            <Alert variant="destructive">
                <AlertTitle>Camera Access Denied</AlertTitle>
                <AlertDescription>
                   To proceed, please grant camera permissions in your browser's settings.
                </AlertDescription>
            </Alert>
          )}
        </div>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => setIsOpen(false)}>Cancel</Button>
          <Button 
            type="button" 
            onClick={handleCapture} 
            disabled={isProcessing || hasCameraPermission !== true}
          >
            {isProcessing ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Camera className="mr-2 h-4 w-4" />
            )}
            {isProcessing ? 'Processing...' : 'Capture Plate'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
