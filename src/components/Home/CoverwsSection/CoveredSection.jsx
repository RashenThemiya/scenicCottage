import { copy } from "@/data/content/components/Home/CoverwsSection/CoveredSectionData.js";
import React from "react";
import { motion } from "motion/react";
import { CarRentalSharpIcon, SecuritySharpIcon, ExploreSharpIcon, FireTruckSharpIcon, VolunteerActivismSharpIcon } from "@/components/Common/ServiceIcons";
export default function CoveredSection() {
    const items = [
        {
            icon: <SecuritySharpIcon sx={{ fontSize: 80 }}/>,
            title: copy.safety_title,
            description: copy.safety_description,
        },
        {
            icon: <CarRentalSharpIcon sx={{ fontSize: 80 }}/>,
            title: copy.vehicle_title,
            description: copy.vehicle_description,
        },
        {
            icon: <ExploreSharpIcon sx={{ fontSize: 80 }}/>,
            title: copy.guide_title,
            description: copy.guide_description,
        },
        {
            icon: <FireTruckSharpIcon sx={{ fontSize: 80 }}/>,
            title: copy.support_title,
            description: copy.support_description,
        },
        {
            icon: <VolunteerActivismSharpIcon sx={{ fontSize: 80 }}/>,
            title: copy.hospitality_title,
            description: copy.hospitality_description,
        },
    ];
    return (<section className="bg-[#003B14] text-white py-16 px-6 md:px-16 text-center">
      <h2 className="text-3xl md:text-6xl mb-12">{copy.weve_got_you_covered}</h2>

      {/* First Row (3 Items) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-12 justify-items-center">
        {items.slice(0, 3).map((item, idx) => (<motion.div key={idx} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: idx * 0.15 }} whileHover={{ y: -10 }} className="flex flex-col items-center max-w-xs text-center space-y-4 cursor-pointer ">
            <motion.div whileHover={{ scale: 1.15, rotate: [0, -5, 5, 0] }} transition={{ type: "spring", stiffness: 300, damping: 15 }} className="text-white">
              {item.icon}
            </motion.div>
            <motion.h3 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: idx * 0.15 + 0.2 }} className=" text-white text-4xl">
              {item.title}
            </motion.h3>
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: idx * 0.15 + 0.3 }} className="text-gray-300 text-m">
              {item.description}
            </motion.p>
          </motion.div>))}
      </div>

      {/* Second Row (2 Items) */}
      <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 gap-12 justify-items-center">
        {items.slice(3).map((item, idx) => (<motion.div key={idx} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: idx * 0.15 + 0.15 }} whileHover={{ y: -10 }} className="flex flex-col items-center max-w-xs text-center space-y-4 cursor-pointer">
            <motion.div whileHover={{ scale: 1.15, rotate: [0, -5, 5, 0] }} transition={{ type: "spring", stiffness: 300, damping: 15 }} className="text-white">
              {item.icon}
            </motion.div>
            <motion.h3 initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: idx * 0.15 + 0.25 }} className=" text-4xl">
              {item.title}
            </motion.h3>
            <motion.p initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: idx * 0.15 + 0.35 }} className="text-gray-300 text-m">
              {item.description}
            </motion.p>
          </motion.div>))}
      </div>
    </section>);
}
