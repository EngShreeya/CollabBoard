import { Pencil, Trash2 } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

function TaskCard({
  card,
  onEdit,
  onDelete,
  canEdit = true,
  isOverlay = false,
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: `card-${card.id}`,
    data: { type: "card", card },
    disabled: isOverlay || !canEdit,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const shortId = String(card.id).slice(-4);

  return (
    <div
      ref={isOverlay ? undefined : setNodeRef}
      style={isOverlay ? undefined : style}
      {...(isOverlay || !canEdit ? {} : attributes)}
      {...(isOverlay || !canEdit ? {} : listeners)}
      className={`bg-white p-4 rounded-lg border border-[#E2DCF2] transition select-none touch-none ${
        isOverlay
          ? "shadow-xl rotate-2 cursor-grabbing ring-2 ring-[#6D4AFF]"
          : isDragging
          ? "opacity-40 shadow-sm cursor-grabbing"
          : canEdit
          ? "shadow-sm hover:shadow-md hover:border-[#C7BFE6] cursor-grab"
          : "shadow-sm"
      }`}
    >
      <div className="flex justify-between items-start gap-2">
        <p className="text-sm font-medium text-[#2E284A]">{card.title}</p>

        {!isOverlay && canEdit && (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              title="Edit card"
              className="p-1 rounded text-[#8E86AD] hover:bg-[#F1EEFA] hover:text-[#6D4AFF] transition cursor-pointer"
            >
              <Pencil size={14} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              title="Delete card"
              className="p-1 rounded text-[#8E86AD] hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {card.description && (
        <p className="text-xs text-[#6E6591] mt-2">{card.description}</p>
      )}

      <div className="flex items-center justify-between mt-4">
        <span className="text-xs text-[#9890B5]">Task #{shortId}</span>

        <div className="w-7 h-7 rounded-full bg-[#EAE7F5] text-[#6D4AFF] flex items-center justify-center text-xs font-semibold">
          U
        </div>
      </div>
    </div>
  );
}

export default TaskCard;
