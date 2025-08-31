
'use client';

import { Button } from '@/components/ui/button';
import { Droplets, MoveRight, Upload } from 'lucide-react';
import Image from 'next/image';
import { useState, useRef, type ChangeEvent } from 'react';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

const initialImages = [
  "https://picsum.photos/seed/clean-water/400/400",
  "https://picsum.photos/seed/water-tanker/400/400",
  "https://picsum.photos/seed/borewell-drilling/400/400",
];

export default function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
  const [images, setImages] = useState<string[]>(initialImages);
  const fileInputRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const newImages = [...images];
        newImages[index] = reader.result as string;
        setImages(newImages);
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileUpload = (index: number) => {
    fileInputRefs[index].current?.click();
  };


  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4 text-center">
      <div className="absolute inset-0 z-0">
        <Image
          src="https://picsum.photos/seed/flowing-water/1920/1080"
          alt="Flowing water background"
          fill
          style={{ objectFit: 'cover' }}
          className="opacity-20"
          data-ai-hint="flowing water"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/50 to-background"></div>
      </div>
      
      <main className="relative z-10 flex w-full max-w-4xl flex-col items-center">
        <div className="mb-6 animate-bounce">
          <Droplets className="h-20 w-20 text-primary" />
        </div>
        
        <h1 className="text-5xl font-bold tracking-tight text-foreground md:text-7xl">
          Vindyaa Aqua Services
        </h1>
        
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground md:text-xl">
          Your Reliable Partner for Pure Water Supply.
        </p>

        <div className="mt-10 grid w-full max-w-2xl grid-cols-1 gap-6 sm:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="flex flex-col items-center gap-2">
                <div className="group relative aspect-square w-full overflow-hidden rounded-lg">
                    <Image
                        src={images[index]}
                        alt={`Feature image ${index + 1}`}
                        fill
                        style={{ objectFit: 'cover' }}
                        className="transition-transform duration-300 group-hover:scale-105"
                        data-ai-hint={
                            index === 0 ? "clean water" :
                            index === 1 ? "water tanker" :
                            "water supply"
                        }
                    />
                </div>
                <input
                    type="file"
                    ref={fileInputRefs[index]}
                    className="hidden"
                    accept="image/*"
                    onChange={(e) => handleImageUpload(e, index)}
                />
                <Button variant="outline" size="sm" onClick={() => triggerFileUpload(index)}>
                    <Upload className="mr-2 h-4 w-4" />
                    Upload Image
                </Button>
              </div>
            ))}
        </div>
        
        <div className="mt-12 flex flex-col sm:flex-row gap-4">
            <Button size="lg" onClick={onGetStarted}>
              <span>Enter Dashboard</span>
              <MoveRight className="ml-2 h-5 w-5" />
            </Button>
        </div>
      </main>
    </div>
  );
}
