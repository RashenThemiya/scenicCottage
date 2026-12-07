import { copy } from "@/data/content/pages/PlacesPageData.js";
import React, { useState, useCallback } from "react";
import Head from "@/components/compat/Head";
import Hero from "@/components/Places/Hero/Hero";
import Location01 from "@/data/location01";
import Location02 from "@/data/location02";
import Location03 from "@/data/location03";
import Location04 from "@/data/location04";
import Location05 from "@/data/location05";
import Location06 from "@/data/location06";
import Location07 from "@/data/location07";
import Location08 from "@/data/location08";
import Image from "@/components/compat/Image";
import { ChevronLeft, ChevronRight } from "lucide-react";
//===================== COMPONENTS (Slider + Detail) =====================//
function LocationSlider({ images }) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const nextSlide = useCallback(() => {
        setCurrentIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));
    }, [images.length]);
    const prevSlide = () => setCurrentIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
    React.useEffect(() => {
        const timer = setTimeout(nextSlide, 5000);
        return () => clearTimeout(timer);
    }, [currentIndex, nextSlide]);
    return (<div className="relative w-full h-[500px] overflow-hidden rounded-2xl shadow-2xl group">
      <div className="flex h-full transition-transform duration-1000 ease-in-out" style={{ transform: `translateX(-${currentIndex * 100}%)` }}>
        {images.map((img, idx) => (<div key={idx} className="relative w-full h-full flex-shrink-0">
            <Image src={img} alt={`View of location ${idx + 1}`} fill className="object-cover"/>
          </div>))}
      </div>

      <div className="absolute inset-0 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <button onClick={prevSlide} className="bg-white/20 backdrop-blur-sm p-3 rounded-full hover:bg-white/40 transition-all hover:scale-110 text-white">
          <ChevronLeft size={32}/>
        </button>
        <button onClick={nextSlide} className="bg-white/20 backdrop-blur-sm p-3 rounded-full hover:bg-white/40 transition-all hover:scale-110 text-white">
          <ChevronRight size={32}/>
        </button>
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3">
        {images.map((_, idx) => (<button key={idx} onClick={() => setCurrentIndex(idx)} className={`h-2 rounded-full transition-all duration-500 ${currentIndex === idx ? "w-8 bg-white" : "w-2 bg-white/50"}`}/>))}
      </div>
    </div>);
}
function LocationDetail({ location }) {
    return (<div className="transition-all duration-500 transform opacity-100 translate-y-0">
      <div className="text-center mb-12 space-y-4">
        <h1 className="text-4xl md:text-6xl font-bold text-gray-900 tracking-tight">
          {location.title}
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto font-light">
          {location.subtitle}
        </p>
      </div>

      <LocationSlider images={location.images}/>

      <div className="grid md:grid-cols-3 gap-10 mt-16 text-lg text-gray-700 leading-relaxed">
        {location.description.map((p, i) => (<p key={i} className="first-letter:text-5xl first-letter:font-bold first-letter:text-green-600 first-letter:mr-3 first-letter:float-left">
            {p}
          </p>))}
      </div>
    </div>);
}
//===================== PLACES PAGE =====================//
export default function PlacesPage() {
    const locations = [
        Location01,
        Location02,
        Location03,
        Location04,
        Location05,
        Location06,
        Location07,
        Location08,
    ];
    const [activeId, setActiveId] = useState(locations[0].id);
    const activeLocation = locations.find((l) => l.id === activeId) || locations[0];
    return (<div className="min-h-screen bg-gray-50">
      {/* SEO Meta Tags */}
      <Head>
        <title>{copy.places_to_visit_near_sigiriya_scenic}</title>
        <meta name="description" content="Explore the top attractions near Sigiriya including Sigiriya Rock Fortress, Pidurangala Rock, Dambulla Cave Temple, Minneriya National Park, Kaudulla National Park, Polonnaruwa, and more. Plan your stay at Scenic Cottage for a perfect Sri Lanka getaway."/>
        <meta name="keywords" content="
          Sigiriya attractions, best things to do Sigiriya, places to visit Sigiriya, Sigiriya tourism, hotels near Sigiriya Rock, Scenic Cottage Sigiriya,
          Dambulla Cave Temple, Pidurangala Rock sunrise, Minneriya National Park elephants, Kaudulla National Park safari, Polonnaruwa ancient city,
          Sri Lanka travel guide, tour Sigiriya, Sigiriya cultural triangle, stay near Sigiriya, Sigiriya guided tours, Sigiriya sightseeing, Sri Lanka nature trips
          "/>
        <link rel="canonical" href="https://www.sceniccottage.com/places"/>

        {/* Structured Data */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{
            __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "TouristDestination",
                "name": "Sigiriya and Surrounding Attractions",
                "description": "Discover top attractions near Sigiriya including Sigiriya Rock Fortress, Pidurangala Rock, Dambulla Cave Temple, Minneriya National Park, Kaudulla National Park, and Polonnaruwa ancient city. Stay at Scenic Cottage for a perfect trip.",
                "url": "https://www.sceniccottage.com/places",
                "geo": {
                    "@type": "GeoCoordinates",
                    "latitude": 7.9569,
                    "longitude": 80.7608,
                },
                "image": [
                    locations[0].images[0],
                    locations[1].images[0],
                    locations[2].images[0],
                ],
                "touristType": "Cultural and Nature Tourism",
            }),
        }}/>
      </Head>

      {/* Hero Section */}
      <Hero />

      {/* Sticky navbar */}
      <nav className="bg-white z-50 mt-10">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap justify-center gap-2 md:gap-4">
          {locations.map((l) => (<button key={l.id} onClick={() => setActiveId(l.id)} className={`px-2 py-1 md:px-4 md:py-2 font-semibold text-sm md:text-2xl cursor-pointer ${activeId === l.id
                ? "text-green-700"
                : "text-gray-500 hover:text-gray-900"}`}>
              {l.name}
            </button>))}
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <LocationDetail location={activeLocation}/>
      </main>
    </div>);
}
