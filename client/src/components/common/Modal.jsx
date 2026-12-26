import { X } from "lucide-react";

function Modal({ title, children, onClose }) {
  return (
    <div className="fixed inset-0 z-50 bg-[#1D1736]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-md rounded-xl shadow-xl border border-[#E2DCF2]">
        <div className="flex items-center justify-between p-5 border-b border-[#EAE7F5]">
          <h2 className="text-lg font-bold text-[#2E284A]">{title}</h2>

          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[#6E6591] hover:bg-[#F1EEFA] hover:text-[#6D4AFF] transition cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5">
          {children}
        </div>
      </div>
    </div>
  );
}

export default Modal;
