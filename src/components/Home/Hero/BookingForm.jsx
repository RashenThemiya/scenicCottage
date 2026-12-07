import { copy } from "@/data/content/components/Home/Hero/BookingFormData.js";
import React, { useState } from "react";
import { useRouter } from "@/lib/navigation";
import { Calendar } from "lucide-react";
const InputField = ({ label, type = "text", options = [], icon: Icon, value, onChange, }) => {
    return (<div className="flex items-center gap-3 px-4 py-3 bg-white/10 backdrop-blur-lg rounded-xl w-full">
      {Icon && <Icon className="w-5 h-5 text-gray-200"/>}

      <div className="flex flex-col flex-1 min-w-0">
        <label className="text-xs text-gray-300 mb-1">{label}</label>

        {type === "select" ? (<select className="bg-transparent text-white outline-none text-sm cursor-pointer w-full" value={value} onChange={(e) => onChange?.(e.target.value)}>
            {options.map((opt, i) => (<option key={i} value={opt} className="bg-gray-900">
                {opt}
              </option>))}
          </select>) : (<input type={type} className="bg-transparent text-white outline-none text-sm w-full" value={value} onChange={(e) => onChange?.(e.target.value)}/>)}
      </div>
    </div>);
};
const BookingForm = () => {
    const router = useRouter();
    const [checkIn, setCheckIn] = useState("");
    const [checkOut, setCheckOut] = useState("");
    const [guests, setGuests] = useState("1 Guest");
    const handleCheckout = () => {
        const params = new URLSearchParams();
        if (checkIn)
            params.append('checkIn', checkIn);
        if (checkOut)
            params.append('checkOut', checkOut);
        router.push(`/rooms?${params.toString()}`);
    };
    return (<div className="flex items-center justify-center px-4 w-full">
      <div className="
          w-full max-w-5xl
          bg-white/10 backdrop-blur-xl rounded-2xl
          p-4
          
          flex flex-col gap-4
          lg:flex-row lg:flex-wrap lg:items-center 
        ">
        {/* Inputs */}
        <div className="flex-1 min-w-[200px]">
          <InputField label="Check in" type="date" icon={Calendar} value={checkIn} onChange={setCheckIn}/>
        </div>

        <div className="flex-1 min-w-[200px]">
          <InputField label="Checkout" type="date" icon={Calendar} value={checkOut} onChange={setCheckOut}/>
        </div>

       
        {/* Button */}
        <button onClick={handleCheckout} className="
            bg-green-400 hover:bg-green-500 text-gray-900 font-semibold
            px-8 py-3 rounded-xl transition
            w-full lg:w-auto
          ">{copy.checkout}</button>
      </div>
    </div>);
};
export default BookingForm;
