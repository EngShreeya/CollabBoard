
import { LayoutDashboard, MoreHorizontal } from "lucide-react";

function BoardCard({ board, onClick }) {
  return (
    <div
      onClick={onClick}
      className="bg-white rounded-xl border border-slate-200 overflow-hidden hover:shadow-lg transition cursor-pointer"
    >
      <div className={`${board.color} h-2`} />

      <div className="p-5">
        <div className="flex justify-between items-start">
          <h4 className="font-bold text-slate-900">
            {board.name}
          </h4>

          <MoreHorizontal size={20} className="text-slate-400" />
        </div>

        <p className="text-sm text-slate-500 mt-2">
          {board.description}
        </p>

        <div className="flex justify-between items-center mt-6">
          <span className="text-xs text-slate-400">
            Project board
          </span>

          <div className="bg-indigo-50 text-indigo-600 rounded-full p-2">
            <LayoutDashboard size={17} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default BoardCard;
