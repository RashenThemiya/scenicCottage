import { copy, static_typeStyles } from "@/data/content/components/Common/CustomAlertData.js";
import React from "react";
import { motion } from "motion/react";
import { CheckCircle, X, Info, AlertTriangle } from "lucide-react";
const CustomAlert = ({ isOpen, onClose, title, message, type = "info", }) => {
    if (!isOpen)
        return null;
    const typeStyles = static_typeStyles;
    const style = typeStyles[type];
    const icons = {
        success: <CheckCircle size={24}/>,
        error: <X size={24}/>,
        warning: <AlertTriangle size={24}/>,
        info: <Info size={24}/>,
    };
    return (<motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[10000] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }} transition={{ duration: 0.2 }} onClick={(e) => e.stopPropagation()} className={`${style.bg} border-2 ${style.border} rounded-2xl shadow-2xl p-6 max-w-md w-full`}>
        <div className="flex items-start gap-4">
          <div className={`${style.icon} ${style.iconBg} flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center`}>
            {icons[type]}
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-800 mb-2">{title}</h3>
            <p className="text-gray-600 text-sm leading-relaxed">{message}</p>
          </div>
        </div>
        <button onClick={onClose} className={`w-full mt-6 py-3 ${style.button} text-white font-bold rounded-xl transition-all active:scale-95 shadow-lg`}>{copy.ok}</button>
      </motion.div>
    </motion.div>);
};
export default CustomAlert;
