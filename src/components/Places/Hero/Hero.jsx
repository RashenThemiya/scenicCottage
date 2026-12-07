import { copy } from "@/data/content/components/Places/Hero/HeroData.js";
import React from 'react';
import Image from "@/components/compat/Image";
const Hero = () => {
    return (<div className="relative h-screen flex items-center justify-center overflow-hidden">

      {/* Background Image */}
      <div className="absolute inset-0 bg-cover bg-center">
        <Image src="/images/Places/places.jpg" alt={copy.discover_wonders_around_sigiriya} fill priority className="object-cover object-center" />
        {/* Dark Overlay */}
        <div className="absolute inset-0 bg-black/60"></div>
      </div>

      {/* Centered Text */}
      <div className="relative z-10 text-center px-4 max-w-4xl mx-auto pt-[10vh]">

        {/* Sub-Heading */}
        <p className="text-white/90 text-sm sm:text-base font-sfpro font-bold uppercase tracking-[0.3em] mb-6">{copy.discover_wonders_around_sigiriya}</p>

        {/* Main Heading */}
        <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-white font-medium leading-tight drop-shadow-lg font-serif">{copy.explore_nature_history}</h1>

        {/* Optional Sub Text (if you want like your previous right-side text) */}
        <p className="mt-6 text-white/80 text-base sm:text-lg md:text-xl max-w-2xl mx-auto drop-shadow">{copy.explore_the_best_attractions_and_hidden}</p>

      </div>

    </div>);
};
export default Hero;
