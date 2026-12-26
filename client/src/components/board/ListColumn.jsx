import { Plus, Pencil, Trash2 } from "lucide-react";
import { useDroppable } from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import TaskCard from "./TaskCard";

function ListColumn({
  list,
  canEdit = true,
  canDeleteList = false,
  onAddCard,
  onRenameList,
  onDeleteList,
  onEditCard,
  onDeleteCard,
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `list-${list.id}`,
    data: { type: "list", listId: list.id },
    disabled: !canEdit,
  });

  const cardIds = list.cards.map((card) => `card-${card.id}`);

  return (
    <div
      className={`bg-[#EAE7F5] rounded-xl p-4 w-80 shrink-0 transition ${
        isOver && canEdit ? "ring-2 ring-[#6D4AFF] bg-[#E1DCF5]" : ""
      }`}
    >
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-bold text-[#2E284A] truncate">{list.title}</h2>

          <span className="text-xs font-semibold bg-white px-2.5 py-0.5 rounded-full text-[#6D4AFF] shrink-0">
            {list.cards.length}
          </span>
        </div>

        {(canEdit || canDeleteList) && (
          <div className="flex items-center gap-1 shrink-0">
            {canEdit && (
              <button
                type="button"
                onClick={() => onRenameList(list)}
                title="Rename list"
                className="p-1.5 rounded-lg text-[#6E6591] hover:bg-white hover:text-[#6D4AFF] transition cursor-pointer"
              >
                <Pencil size={15} />
              </button>
            )}

            {canDeleteList && (
              <button
                type="button"
                onClick={() => onDeleteList(list.id)}
                title="Delete list"
                className="p-1.5 rounded-lg text-[#6E6591] hover:bg-white hover:text-rose-600 transition cursor-pointer"
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
        )}
      </div>

      <SortableContext
        items={cardIds}
        strategy={verticalListSortingStrategy}
      >
        <div ref={setNodeRef} className="space-y-3 min-h-[60px]">
          {list.cards.map((card) => (
            <TaskCard
              key={card.id}
              card={card}
              canEdit={canEdit}
              onEdit={() => onEditCard(list.id, card)}
              onDelete={() => onDeleteCard(list.id, card.id)}
            />
          ))}
        </div>
      </SortableContext>

      {canEdit && (
        <button
          onClick={() => onAddCard(list.id)}
          className="flex items-center gap-2 text-[#5B5282] text-sm font-medium mt-4 hover:text-[#6D4AFF] transition cursor-pointer"
        >
          <Plus size={17} />
          Add a card
        </button>
      )}
    </div>
  );
}

export default ListColumn;
