
'use client';

import { Button } from '@/components/ui/button';
import { Droplets, MoveRight } from 'lucide-react';
import Image from 'next/image';

interface WelcomeScreenProps {
  onGetStarted: () => void;
}

export default function WelcomeScreen({ onGetStarted }: WelcomeScreenProps) {

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background p-4 text-center">
      <div className="absolute inset-0 z-0">
        <Image
          src="https://picsum.photos/seed/abstract-water/1920/1080"
          alt="Water ripples background"
          fill
          style={{ objectFit: 'cover' }}
          className="opacity-20"
          data-ai-hint="abstract water"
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
            <div className="flex flex-col items-center gap-2">
                <div className="group relative aspect-square w-full overflow-hidden rounded-lg">
                    <Image
                        src="https://picsum.photos/seed/clear-water/400/400"
                        alt="Clear, clean water"
                        fill
                        style={{ objectFit: 'cover' }}
                        className="transition-transform duration-300 group-hover:scale-105"
                        data-ai-hint="clear water"
                    />
                </div>
            </div>
            <div className="flex flex-col items-center gap-2">
                <div className="group relative aspect-square w-full overflow-hidden rounded-lg">
                    <Image
                        src="https://picsum.photos/seed/delivery-truck/400/400"
                        alt="Modern water tanker truck"
                        fill
                        style={{ objectFit: 'cover' }}
                        className="transition-transform duration-300 group-hover:scale-105"
                        data-ai-hint="water tanker"
                    />
                </div>
            </div>
            <div className="flex flex-col items-center gap-2">
                <div className="group relative aspect-square w-full overflow-hidden rounded-lg">
                    <Image
                        src="https://picsum.photos/seed/water-source/400/400"
                        alt="Water well or borewell"
                        fill
                        style={{ objectFit: 'cover' }}
                        className="transition-transform duration-300 group-hover:scale-105"
                        data-ai-hint="water well"
                    />
                </div>
            </div>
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
