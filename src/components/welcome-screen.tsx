
'use client';

import { Button } from '@/components/ui/button';
import { Droplets, MoveRight, UploadCloud } from 'lucide-react';
import Image from 'next/image';
import { useState, useRef } from 'react';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

interface ImageUploaderProps {
  initialSrc: string;
  alt: string;
  hint: string;
}

function ImageUploader({ initialSrc, alt, hint }: ImageUploaderProps) {
  const [imageSrc, setImageSrc] = useState(initialSrc);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setImageSrc(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="group relative aspect-square overflow-hidden rounded-lg">
      <Image
        src={imageSrc}
        alt={alt}
        fill
        style={{ objectFit: 'cover' }}
        className="transition-transform duration-300 group-hover:scale-105"
        data-ai-hint={hint}
      />
      <div 
        className="absolute inset-0 flex cursor-pointer items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"
        onClick={handleClick}
      >
        <div className="flex flex-col items-center text-white">
          <UploadCloud className="h-8 w-8" />
          <span className="mt-2 text-sm font-semibold">Upload Image</span>
        </div>
      </div>
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
        accept="image/*"
      />
    </div>
  );
}


export default function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {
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

        <div className="mt-10 grid w-full max-w-md grid-cols-1 gap-4 sm:grid-cols-3">
            <ImageUploader 
              initialSrc="https://picsum.photos/seed/clean-water-stream/400/400"
              alt="Clean water"
              hint="clean water"
            />
            <ImageUploader
              initialSrc="https://picsum.photos/seed/water-tanker-truck/400/400"
              alt="Water tanker truck"
              hint="water tanker"
            />
            <ImageUploader
              initialSrc="https://picsum.photos/seed/water-well-drilling/400/400"
              alt="Water borewell"
              hint="water borewell"
            />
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
