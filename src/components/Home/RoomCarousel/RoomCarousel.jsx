import { copy } from "@/data/content/components/Home/RoomCarousel/RoomCarouselData.js";
import { apiRequest } from "@/services/frontendApi";
import React, { useRef, useState, useEffect } from "react";
import RoomCard from "@/components/Home/RoomCarousel/RoomCard";
import svgPaths from "../../Helper/Navbar/svgpath";
import { ChevronLeft, ChevronRight } from "lucide-react";
const RoomCarousel = () => {
    const scrollRef = useRef(null);
    const [rooms, setRooms] = useState([]);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);
    const [isHovered, setIsHovered] = useState(false);
    // Fetch rooms from backend
    const fetchRooms = async () => {
        try {
            const res = await apiRequest("/api/rooms"); // replace with your backend endpoint
            const data = await res.json();
            setRooms(data.rooms || []); // ensure we always have an array
        }
        catch (err) {
            console.error("Error fetching rooms:", err);
        }
    };
    useEffect(() => {
        fetchRooms();
    }, []);
    // Update arrow visibility
    const updateArrows = () => {
        if (!scrollRef.current)
            return;
        const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
        setCanScrollLeft(scrollLeft > 0);
        setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
    };
    // Scroll by card width dynamically
    const scroll = (direction) => {
        if (!scrollRef.current)
            return;
        const card = scrollRef.current.querySelector(".carousel-card");
        if (!card)
            return;
        const scrollAmount = card.offsetWidth + parseInt(getComputedStyle(card).marginRight || "0", 10);
        scrollRef.current.scrollBy({
            left: direction === "left" ? -scrollAmount : scrollAmount,
            behavior: "smooth",
        });
    };
    // Auto-slide one card every 3 seconds
    /*useEffect(() => {
      if (isHovered) return; // pause on hover
      const interval = setInterval(() => {
        if (!scrollRef.current) return;
        const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
        const card = scrollRef.current.querySelector<HTMLDivElement>(".carousel-card");
        if (!card) return;
  
        const scrollAmount =
          card.offsetWidth + parseInt(getComputedStyle(card).marginRight || "0", 10);
  
        if (scrollLeft + clientWidth >= scrollWidth - 1) {
          scrollRef.current.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          scrollRef.current.scrollBy({ left: scrollAmount, behavior: "smooth" });
        }
      }, 3000);
  
      return () => clearInterval(interval);
    }, [isHovered]); */
    // Update arrows on resize
    useEffect(() => {
        updateArrows();
        window.addEventListener("resize", updateArrows);
        return () => window.removeEventListener("resize", updateArrows);
    }, [rooms]);
    return (<div className="bg-[#f9f7f4] pt-12 md:pt-16 pb-0 rounded-t-[50px] relative overflow-hidden">
      {/* Title */}
      <h2 className="text-center text-2xl md:text-3xl font-bold mb-8 md:mb-10 px-5 md:px-10">{copy.experience_natures_comfort_in_every_room}</h2>

      {/* Carousel */}
      <div className="relative flex items-center justify-center px-4 md:px-12" onMouseEnter={() => setIsHovered(true)} onMouseLeave={() => setIsHovered(false)}>
        {/* Left Arrow */}
        {canScrollLeft && (<button onClick={() => scroll("left")} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 p-2 md:p-3 rounded-full bg-white/80 hover:bg-white shadow-md" aria-label={copy.scroll_left}>
            <ChevronLeft className="w-6 h-6 text-[#007326]"/>
          </button>)}

        {/* Scrollable list */}
        <div ref={scrollRef} onScroll={updateArrows} className="flex gap-4 sm:gap-6 md:gap-10 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar py-4 w-full">
          {rooms.length === 0 ? (<div className="w-full flex flex-col items-center justify-center min-h-[250px]">
      
      {/* The Spinner */}
      <div className="animate-spin rounded-full h-10 w-10 border-4 border-gray-200 border-t-green-600 mb-4"></div>
      
      {/* The Text */}
      <p className="text-gray-500 font-medium">{copy.loading_rooms_details}</p>
    </div>) : (rooms.map((room, idx) => (<div key={room.id} className="carousel-card snap-center shrink-0 w-[75vw] sm:w-[260px] md:w-[300px] lg:w-[320px]">
                <RoomCard room={room} index={idx}/>
              </div>)))}
        </div>

        {/* Right Arrow */}
        {canScrollRight && (<button onClick={() => scroll("right")} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 p-2 md:p-3 rounded-full bg-white/80 hover:bg-white shadow-md" aria-label={copy.scroll_right}>
            <ChevronRight className="w-6 h-6 text-[#007326]"/>
          </button>)}
      </div>

      {/* Bottom Section */}
      <div className="relative bg-[#003B14] text-white mt-12 md:mt-16 px-4 sm:px-8 md:px-20 pt-12 md:pt-16 pb-28 md:pb-32 text-center">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10 md:h-[260px] items-start md:items-center text-left md:text-center">
          <div>
            <h3 className="font-bold text-xl md:text-[28px] lg:text-[32px] mb-2">{copy.experience_it_all}</h3>
            <p className="font-semibold text-[14px] sm:text-[16px] md:text-[18px] text-gray-300 leading-relaxed mt-4 md:mt-5">{copy.from_peaceful_cabanas_to_scenic_nature}</p>
          </div>

          <div>
            <h3 className="font-bold text-xl md:text-[28px] lg:text-[32px] mb-2">{copy.everything_you_need}</h3>
            <p className="font-semibold text-[14px] sm:text-[16px] md:text-[18px] text-gray-300 leading-relaxed mt-4 md:mt-5">{copy.relax_dine_explore_all_with_warmth}</p>
          </div>

          <div>
            <h3 className="font-bold text-xl md:text-[28px] lg:text-[32px] mb-2">{copy.exclusive_offers}</h3>
            <p className="font-semibold text-[14px] sm:text-[16px] md:text-[18px] text-gray-300 leading-relaxed mt-4 md:mt-5">{copy.book_direct_for_great_rates_and}</p>
          </div>
        </div>

        {/* Bottom Curve SVG */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[60px] w-full flex justify-center items-center overflow-visible">
          <div className="flex-none rotate-[180deg] overflow-visible">
            <div className="relative h-[60px] w-full max-w-[1057px] flex justify-center items-center overflow-visible">
              <svg className="block w-full h-full overflow-visible" viewBox="0 0 1057 49" fill="none" preserveAspectRatio="none">
                <path d={svgPaths.p3e25ed70} fill="#FFFFFF"/>
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>);
};
export default RoomCarousel;
