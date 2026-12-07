import { copy } from "@/data/content/components/Home/RoomCarousel/RoomCardData.js";
import React, { useState } from "react";
import Image from "@/components/compat/Image";
import Slider from "react-slick";
import { FaBed, FaUsers, FaWifi, FaFan, FaTv, FaParking, FaChair, FaSnowflake, FaDoorOpen } from "react-icons/fa"; // ✅ Added missing imports
import { motion } from "motion/react";
import { useRouter } from "@/lib/navigation";
import svgpath from "@/components/Helper/Navbar/svgpath";
// ==================== IMAGE SECTION ====================
const RoomImageSection = ({ images, name, isFavorited, setIsFavorited, activeSlide, setActiveSlide }) => {
    const sliderSettings = {
        dots: false,
        infinite: true,
        speed: 800,
        slidesToShow: 1,
        slidesToScroll: 1,
        autoplay: true,
        autoplaySpeed: 3000,
        arrows: false,
        beforeChange: (_, next) => setActiveSlide(next),
        pauseOnHover: true,
    };
    return (<div className="relative w-full h-[240px] overflow-hidden bg-gray-200">
      <Slider {...sliderSettings} className="h-full">
        {images.map((img, idx) => (<div key={idx} className="relative w-full h-[240px]">
            <Image src={img} alt={`${name}-${idx}`} fill sizes="(max-width: 639px) 75vw, (max-width: 767px) 260px, (max-width: 1023px) 300px, 320px" className="object-cover transition-transform duration-700 group-hover:scale-105"/>
          </div>))}
      </Slider>

      <motion.button type="button" aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"} whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }} onClick={(event) => {
        event.stopPropagation();
        setIsFavorited(!isFavorited);
      }} className="absolute right-3 top-3 w-8 h-8 flex items-center justify-center cursor-pointer z-10 bg-white/80 rounded-full backdrop-blur-sm shadow-sm">
        <svg className="w-5 h-5" fill={isFavorited ? "#ff6b6b" : "none"} stroke={isFavorited ? "#ff6b6b" : "#4a4a4a"} strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d={svgpath.pea4b2f0}/>
        </svg>
      </motion.button>

      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
        {images.map((_, dot) => (<div key={dot} className={`h-1.5 rounded-full transition-all duration-300 ${activeSlide === dot ? "bg-white w-6" : "bg-white/50 w-1.5"}`}/>))}
      </div>
    </div>);
};
// ==================== DATA SECTION ====================
const RoomDataSection = ({ room }) => {
    const formattedCapacity = `${room.capacity} Adult${room.capacity > 1 ? "s" : ""}`;
    const bedInfo = room.bedrooms && room.bedrooms.length > 0
        ? room.bedrooms.map(b => b.bedType).join(" & ")
        : "Bedding info";
    // ✅ COMPLETE ICON MAPPING
    // Checks every possible backend key and assigns an icon
    const allFeatures = [
        { key: 'ac', icon: <FaSnowflake />, label: "AC" },
        { key: 'wifi', icon: <FaWifi />, label: "WiFi" },
        { key: 'tv', icon: <FaTv />, label: "TV" },
        { key: 'fan', icon: <FaFan />, label: "Fan" },
        { key: 'parking', icon: <FaParking />, label: "Parking" },
        { key: 'sittingArea', icon: <FaChair />, label: "Sitting Area" },
        { key: 'balcony', icon: <FaDoorOpen />, label: "Balcony" },
    ];
    // Filter: Only show icons where room[key] === "YES" (or "AC" for ac)
    const activeIcons = allFeatures.filter(f => {
        // @ts-ignore - Dynamic access to room properties
        const val = room[f.key];
        return val === "YES" || val === "AC";
    });
    return (<div className="p-5 flex flex-col gap-3">
      <div className="flex justify-between items-start gap-2">
        <h3 className="text-xl font-bold text-gray-800 leading-tight line-clamp-1 group-hover:text-red-600 transition-colors duration-200" title={room.name}>
          {room.name}
        </h3>
        <div className="text-right shrink-0">
          <span className="text-lg font-bold text-[#C49C74]">{copy.text}{room.cost}</span>
          <span className="block text-[10px] text-gray-400 uppercase font-medium">{copy.night}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-gray-500 font-medium">
        <div className="flex items-center gap-1.5">
          <FaBed className="text-gray-400"/>
          <span>{bedInfo}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <FaUsers className="text-gray-400"/>
          <span>{formattedCapacity}</span>
        </div>
      </div>

      {/* ✅ RENDER ALL ICONS DYNAMICALLY */}
      {activeIcons.length > 0 && (<div className="pt-3 mt-1 border-t border-gray-100 flex gap-4 text-gray-400 text-lg flex-wrap">
          {activeIcons.map((feat) => (<div key={feat.key} title={feat.label} className="hover:text-gray-600 transition-colors">
              {feat.icon}
            </div>))}
        </div>)}
    </div>);
};
// ==================== MAIN ROOM CARD ====================
const RoomCard = ({ room, index }) => {
    const router = useRouter();
    const [isFavorited, setIsFavorited] = useState(false);
    const [activeSlide, setActiveSlide] = useState(0);
    const rawImages = [room.img1, room.img2, room.img3, room.img4].filter(Boolean);
    const sliderImages = rawImages.length ? rawImages : ["/images/Rooms/deluxe double room.jpg"];
    const openRoom = () => router.push(`/rooms#room-${room.id}`);
    return (<motion.div role="link" tabIndex={0} aria-label={`View ${room.name}`} onClick={openRoom} onKeyDown={(event) => {
      if (event.key === "Enter") openRoom();
    }} initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: index * 0.1 }} className="w-full shrink-0 relative bg-white rounded-[20px] shadow-lg hover:shadow-xl transition-all duration-300 border border-gray-100 overflow-hidden group mx-auto max-w-[340px] cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-green-600/40">
      <RoomImageSection images={sliderImages} name={room.name} isFavorited={isFavorited} setIsFavorited={setIsFavorited} activeSlide={activeSlide} setActiveSlide={setActiveSlide}/>
      <RoomDataSection room={room}/>
    </motion.div>);
};
export default RoomCard;
