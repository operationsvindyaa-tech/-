
'use client';

import { Button } from '@/components/ui/button';
import { Droplets, MoveRight, Upload } from 'lucide-react';
import Image from 'next/image';
import { useState, useRef, useEffect } from 'react';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

const initialImages = [
  { id: 'img1', src: "https://picsum.photos/seed/water-drop/400/400", hint: "water drop" },
  { id: 'img2', src: "https://picsum.photos/seed/water-tanker/400/400", hint: "water tanker" },
  { id: 'img3', src: "https://picsum.photos/seed/watering-trees/400/400", hint: "watering trees" },
];

export default function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
  const [images, setImages] = useState(initialImages);
  const fileInputRefs = {
    img1: useRef<HTMLInputElement>(null),
    img2: useRef<HTMLInputElement>(null),
    img3: useRef<HTMLInputElement>(null),
  };

  useEffect(() => {
    try {
      const savedImages = localStorage.getItem('welcomeImages');
      if (savedImages) {
        setImages(JSON.parse(savedImages));
      }
    } catch (error) {
        console.error("Failed to load images from local storage", error);
        // If parsing fails, stick with initial images
        setImages(initialImages);
    }
  }, []);

  const handleImageUpload = (id: keyof typeof fileInputRefs, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const newImages = images.map((img) => 
          img.id === id ? { ...img, src: e.target?.result as string } : img
        );
        setImages(newImages);
        try {
            localStorage.setItem('welcomeImages', JSON.stringify(newImages));
        } catch (error) {
            console.error("Failed to save images to local storage", error);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = (id: keyof typeof fileInputRefs) => {
    fileInputRefs[id].current?.click();
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4 text-center">
      <div className="absolute inset-0 z-0">
        <Image
          src="https://picsum.photos/seed/aqua-bg/1920/1080"
          alt="Water droplets background"
          fill
          style={{ objectFit: 'cover' }}
          className="opacity-20"
          data-ai-hint="water abstract"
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
            {images.map((image) => (
              <div key={image.id} className="group relative aspect-square w-full overflow-hidden rounded-lg">
                <Image
                    src={image.src}
                    alt={`Feature image for ${image.hint}`}
                    fill
                    style={{ objectFit: 'cover' }}
                    className="transition-transform duration-300 group-hover:scale-105"
                    data-ai-hint={image.hint}
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <input
                        type="file"
                        accept="image/*"
                        ref={fileInputRefs[image.id as keyof typeof fileInputRefs]}
                        className="hidden"
                        onChange={(e) => handleImageUpload(image.id as keyof typeof fileInputRefs, e)}
                    />
                    <Button
                        variant="outline"
                        onClick={() => triggerFileInput(image.id as keyof typeof fileInputRefs)}
                    >
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Image
                    </Button>
                </div>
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
