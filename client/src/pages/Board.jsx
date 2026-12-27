import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  Plus,
  Trash2,
  Sparkles,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";

import BoardHeader from "../components/board/BoardHeader";
import ListColumn from "../components/board/ListColumn";
import TaskCard from "../components/board/TaskCard";
import Modal from "../components/common/Modal";
import api from "../services/api";

// Helper to find which list contains a given dnd-kit id ("card-..." or "list-...")
const findListIdByDndId = (lists, dndId) => {
  if (!dndId) return null;
  const idStr = String(dndId);

  if (idStr.startsWith("list-")) {
    const rawListId = idStr.replace("list-", "");
    const found = lists.find((list) => String(list.id) === rawListId);
    return found ? found.id : null;
  }

  if (idStr.startsWith("card-")) {
    const rawCardId = idStr.replace("card-", "");
    const found = lists.find((list) =>
      list.cards.some((card) => String(card.id) === rawCardId)
    );
    return found ? found.id : null;
  }

  return null;
};

function Board() {
  const { boardId } = useParams();
  const navigate = useNavigate();

  const [board, setBoard] = useState(null);
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Drag overlay state
  const [activeCard, setActiveCard] = useState(null);

  // List/Card modal state
  const [modal, setModal] = useState({
    open: false,
    type: "",
    listId: null,
    cardId: null,
  });
  const [inputValue, setInputValue] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  // Members modal state
  const [membersOpen, setMembersOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("member");
  const [memberError, setMemberError] = useState("");
  const [memberSaving, setMemberSaving] = useState(false);

  // AI Summary modal state
  const [aiOpen, setAiOpen] = useState(false);
  const [aiSummary, setAiSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");

  const role = board?.role || "viewer";
  const canEdit = role === "owner" || role === "member";
  const isOwner = role === "owner";

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const fetchBoard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get(`/boards/${boardId}`);
      setBoard(res.data.board);
      setLists(res.data.lists);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load board");
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    fetchBoard();
  }, [fetchBoard]);

  // AI Summary handler
  const handleGenerateAiSummary = async () => {
    setAiOpen(true);
    setAiLoading(true);
    setAiError("");
    try {
      const res = await api.post(`/boards/${boardId}/ai-summary`);
      setAiSummary(res.data.summary);
    } catch (err) {
      setAiError(
        err.response?.data?.message ||
          "Failed to generate AI summary. Please try again."
      );
    } finally {
      setAiLoading(false);
    }
  };

  // Open members modal and load members
  const openMembersModal = async () => {
    setMemberError("");
    setMembersOpen(true);
    try {
      const res = await api.get(`/boards/${boardId}/members`);
      setMembers(res.data.members);
    } catch (err) {
      setMemberError(err.response?.data?.message || "Failed to load members");
    }
  };

  const handleAddOrUpdateMember = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setMemberError("");
    setMemberSaving(true);
    try {
      const res = await api.post(`/boards/${boardId}/members`, {
        email: inviteEmail.trim(),
        role: inviteRole,
      });

      const updatedMember = res.data.member;
      setMembers((prev) => {
        const exists = prev.some((m) => m.userId === updatedMember.userId);
        if (exists) {
          return prev.map((m) =>
            m.userId === updatedMember.userId ? updatedMember : m
          );
        }
        return [...prev, updatedMember];
      });
      setInviteEmail("");
    } catch (err) {
      setMemberError(err.response?.data?.message || "Failed to add member");
    } finally {
      setMemberSaving(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm("Remove this member from the board?")) return;

    try {
      await api.delete(`/boards/${boardId}/members/${memberId}`);
      setMembers((prev) => prev.filter((m) => m.userId !== memberId));
    } catch (err) {
      setMemberError(err.response?.data?.message || "Failed to remove member");
    }
  };

  const handleDeleteBoard = async () => {
    if (
      !window.confirm(
        "Delete this board and all its lists & cards permanently?"
      )
    ) {
      return;
    }

    try {
      await api.delete(`/boards/${boardId}`);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete board");
    }
  };

  // Drag handlers
  const handleDragStart = (event) => {
    if (!canEdit) return;
    const { active } = event;
    if (active.data.current?.type === "card") {
      setActiveCard(active.data.current.card);
    }
  };

  const handleDragOver = (event) => {
    if (!canEdit) return;
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (activeId === overId || !activeId.startsWith("card-")) return;

    const activeCardId = activeId.replace("card-", "");

    setLists((prev) => {
      const sourceListId = findListIdByDndId(prev, activeId);
      const targetListId = findListIdByDndId(prev, overId);

      if (!sourceListId || !targetListId || sourceListId === targetListId) {
        return prev;
      }

      const sourceList = prev.find((l) => l.id === sourceListId);
      const targetList = prev.find((l) => l.id === targetListId);
      if (!sourceList || !targetList) return prev;

      const movingCard = sourceList.cards.find(
        (c) => String(c.id) === activeCardId
      );
      if (!movingCard) return prev;

      const newSourceCards = sourceList.cards.filter(
        (c) => String(c.id) !== activeCardId
      );

      const newTargetCards = [...targetList.cards];
      if (overId.startsWith("card-")) {
        const overCardId = overId.replace("card-", "");
        const overIndex = newTargetCards.findIndex(
          (c) => String(c.id) === overCardId
        );
        if (overIndex >= 0) {
          newTargetCards.splice(overIndex, 0, movingCard);
        } else {
          newTargetCards.push(movingCard);
        }
      } else {
        newTargetCards.push(movingCard);
      }

      return prev.map((list) => {
        if (list.id === sourceListId) return { ...list, cards: newSourceCards };
        if (list.id === targetListId) return { ...list, cards: newTargetCards };
        return list;
      });
    });
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveCard(null);
    if (!canEdit || !over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    if (!activeId.startsWith("card-")) return;

    const activeCardId = activeId.replace("card-", "");

    // Compute updated lists state so we know exact final list & position
    let updatedLists = lists;
    const sourceListId = findListIdByDndId(lists, activeId);
    const targetListId = findListIdByDndId(lists, overId);

    if (
      sourceListId &&
      targetListId &&
      sourceListId === targetListId &&
      overId.startsWith("card-") &&
      activeId !== overId
    ) {
      const overCardId = overId.replace("card-", "");
      updatedLists = lists.map((list) => {
        if (list.id !== sourceListId) return list;

        const oldIndex = list.cards.findIndex(
          (c) => String(c.id) === activeCardId
        );
        const newIndex = list.cards.findIndex(
          (c) => String(c.id) === overCardId
        );
        if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) {
          return list;
        }
        return { ...list, cards: arrayMove(list.cards, oldIndex, newIndex) };
      });
      setLists(updatedLists);
    }

    // Find final list & index to persist in MongoDB
    const finalList = updatedLists.find((l) =>
      l.cards.some((c) => String(c.id) === activeCardId)
    );
    if (!finalList) return;

    const finalPosition = finalList.cards.findIndex(
      (c) => String(c.id) === activeCardId
    );

    try {
      await api.patch(`/boards/${boardId}/cards/${activeCardId}/move`, {
        targetListId: finalList.id,
        targetPosition: finalPosition,
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save card position");
      fetchBoard();
    }
  };

  // Modal helpers
  const openModal = (type, listId = null, item = null) => {
    setInputValue(item?.title || "");
    setDescription(item?.description || "");
    setModal({
      open: true,
      type,
      listId,
      cardId: type === "editCard" ? item?.id : null,
    });
  };

  const closeModal = () => {
    setModal({ open: false, type: "", listId: null, cardId: null });
    setInputValue("");
    setDescription("");
  };

  // CRUD API handlers
  const addList = async () => {
    if (!inputValue.trim()) return;
    const res = await api.post(`/boards/${boardId}/lists`, {
      title: inputValue.trim(),
    });
    setLists((prev) => [...prev, res.data.list]);
    closeModal();
  };

  const renameList = async () => {
    if (!inputValue.trim()) return;
    const res = await api.patch(`/boards/${boardId}/lists/${modal.listId}`, {
      title: inputValue.trim(),
    });
    setLists((prev) =>
      prev.map((list) =>
        list.id === modal.listId
          ? { ...list, title: res.data.list.title }
          : list
      )
    );
    closeModal();
  };

  const deleteList = async (listId) => {
    if (!window.confirm("Delete this list and all its cards?")) return;
    try {
      await api.delete(`/boards/${boardId}/lists/${listId}`);
      setLists((prev) => prev.filter((list) => list.id !== listId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete list");
    }
  };

  const addCard = async () => {
    if (!inputValue.trim()) return;
    const res = await api.post(
      `/boards/${boardId}/lists/${modal.listId}/cards`,
      {
        title: inputValue.trim(),
        description: description.trim(),
      }
    );
    setLists((prev) =>
      prev.map((list) =>
        list.id === modal.listId
          ? { ...list, cards: [...list.cards, res.data.card] }
          : list
      )
    );
    closeModal();
  };

  const editCard = async () => {
    if (!inputValue.trim()) return;
    const res = await api.patch(`/boards/${boardId}/cards/${modal.cardId}`, {
      title: inputValue.trim(),
      description: description.trim(),
    });
    setLists((prev) =>
      prev.map((list) =>
        list.id === modal.listId
          ? {
              ...list,
              cards: list.cards.map((card) =>
                card.id === modal.cardId ? res.data.card : card
              ),
            }
          : list
      )
    );
    closeModal();
  };

  const deleteCard = async (listId, cardId) => {
    if (!window.confirm("Delete this card?")) return;
    try {
      await api.delete(`/boards/${boardId}/cards/${cardId}`);
      setLists((prev) =>
        prev.map((list) =>
          list.id === listId
            ? { ...list, cards: list.cards.filter((c) => c.id !== cardId) }
            : list
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete card");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (modal.type === "list") await addList();
      else if (modal.type === "renameList") await renameList();
      else if (modal.type === "card") await addCard();
      else if (modal.type === "editCard") await editCard();
    } catch (err) {
      setError(err.response?.data?.message || "Action failed. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const isListModal = modal.type === "list" || modal.type === "renameList";
  const isCardModal = modal.type === "card" || modal.type === "editCard";
  const isEditMode = modal.type === "renameList" || modal.type === "editCard";

  const modalTitleMap = {
    list: "Create New List",
    renameList: "Rename List",
    card: "Create New Card",
    editCard: "Edit Card",
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F5FB] flex items-center justify-center">
        <p className="text-[#5B5282] font-medium">Loading board...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5FB]">
      <BoardHeader
        boardTitle={board?.title}
        role={role}
        onBack={() => navigate("/dashboard")}
        onOpenMembers={openMembersModal}
        onOpenAiSummary={handleGenerateAiSummary}
        onDeleteBoard={handleDeleteBoard}
      />

      {error && (
        <div className="mx-6 mt-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 flex justify-between items-center">
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="text-rose-600 font-semibold ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <main className="p-6">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setActiveCard(null)}
        >
          <div className="flex gap-5 overflow-x-auto items-start pb-5">
            {lists.map((list) => (
              <ListColumn
                key={list.id}
                list={list}
                canEdit={canEdit}
                canDeleteList={isOwner}
                onAddCard={(listId) => openModal("card", listId)}
                onRenameList={(l) => openModal("renameList", l.id, l)}
                onDeleteList={deleteList}
                onEditCard={(listId, card) =>
                  openModal("editCard", listId, card)
                }
                onDeleteCard={deleteCard}
              />
            ))}

            {canEdit && (
              <button
                onClick={() => openModal("list")}
                className="bg-[#EAE7F5]/60 hover:bg-[#EAE7F5] border border-dashed border-[#C7BFE6] rounded-xl p-4 w-72 shrink-0 flex items-center gap-2 text-[#5B5282] hover:text-[#6D4AFF] font-medium transition cursor-pointer"
              >
                <Plus size={18} />
                Add another list
              </button>
            )}
          </div>

          <DragOverlay>
            {activeCard ? <TaskCard card={activeCard} isOverlay /> : null}
          </DragOverlay>
        </DndContext>
      </main>

      {/* List / Card Modal */}
      {modal.open && (
        <Modal title={modalTitleMap[modal.type]} onClose={closeModal}>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#2E284A] mb-2">
                {isListModal ? "List name" : "Card title"}
              </label>

              <input
                autoFocus
                required
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={
                  isListModal ? "Enter list name" : "Enter card title"
                }
                className="w-full border border-[#DCD6EE] rounded-lg px-4 py-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF] focus:border-[#6D4AFF]"
              />
            </div>

            {isCardModal && (
              <div>
                <label className="block text-sm font-medium text-[#2E284A] mb-2">
                  Description (optional)
                </label>

                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe this task..."
                  rows={3}
                  className="w-full border border-[#DCD6EE] rounded-lg px-4 py-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF] focus:border-[#6D4AFF]"
                />
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="px-4 py-2 rounded-lg border border-[#DCD6EE] text-[#5B5282] hover:bg-[#F6F5FB] cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-[#6D4AFF] text-white hover:bg-[#5A38EB] disabled:opacity-60 font-medium transition cursor-pointer"
              >
                {saving ? "Saving..." : isEditMode ? "Save" : "Create"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Members & RBAC Modal */}
      {membersOpen && (
        <Modal title="Board Members" onClose={() => setMembersOpen(false)}>
          <div className="space-y-4">
            {memberError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-700">
                {memberError}
              </div>
            )}

            {isOwner && (
              <form
                onSubmit={handleAddOrUpdateMember}
                className="space-y-3 pb-4 border-b border-[#EAE7F5]"
              >
                <p className="text-xs font-semibold text-[#6E6591] uppercase tracking-wide">
                  Add or update member role
                </p>

                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Registered user email"
                  className="w-full border border-[#DCD6EE] rounded-lg px-3 py-2 text-sm text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                />

                <div className="flex gap-2">
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="flex-1 border border-[#DCD6EE] rounded-lg px-3 py-2 text-sm text-[#2E284A] outline-none focus:ring-2 focus:ring-[#6D4AFF]"
                  >
                    <option value="member">Member (edit & move cards)</option>
                    <option value="viewer">Viewer (read-only)</option>
                  </select>

                  <button
                    type="submit"
                    disabled={memberSaving}
                    className="px-4 py-2 rounded-lg bg-[#6D4AFF] hover:bg-[#5A38EB] disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
                  >
                    {memberSaving ? "Saving..." : "Save"}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {members.map((m) => (
                <div
                  key={m.userId}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[#F6F5FB]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#2E284A] truncate">
                      {m.name}
                    </p>
                    <p className="text-xs text-[#6E6591] truncate">{m.email}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-semibold capitalize px-2 py-0.5 rounded-full bg-white text-[#6D4AFF]">
                      {m.role}
                    </span>

                    {isOwner && m.role !== "owner" && (
                      <button
                        type="button"
                        onClick={() => handleRemoveMember(m.userId)}
                        title="Remove member"
                        className="p-1 text-[#8E86AD] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Modal>
      )}

      {/* AI Summary Dashboard Modal */}
      {aiOpen && (
        <Modal
          title="AI Summary Dashboard"
          onClose={() => setAiOpen(false)}
        >
          <div className="space-y-4">
            {aiLoading && (
              <div className="py-8 flex flex-col items-center justify-center text-center gap-3">
                <Sparkles className="text-[#6D4AFF] animate-pulse" size={28} />
                <p className="text-sm font-medium text-[#5B5282]">
                  Analyzing your board with Gemini...
                </p>
              </div>
            )}

            {!aiLoading && aiError && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2.5 text-sm text-rose-700">
                {aiError}
              </div>
            )}

            {!aiLoading && !aiError && aiSummary && (
              <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
                {/* Overview */}
                <div className="rounded-lg bg-[#F6F5FB] p-3.5 border border-[#EAE7F5]">
                  <p className="text-xs font-semibold text-[#6D4AFF] uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                    <Sparkles size={14} />
                    Overview
                  </p>
                  <p className="text-sm text-[#2E284A] leading-relaxed">
                    {aiSummary.overview}
                  </p>
                </div>

                {/* Bottlenecks */}
                {aiSummary.bottlenecks?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-amber-700 uppercase tracking-wide flex items-center gap-1.5 mb-2">
                      <AlertTriangle size={14} />
                      Bottlenecks
                    </p>
                    <ul className="space-y-1.5">
                      {aiSummary.bottlenecks.map((item, idx) => (
                        <li
                          key={idx}
                          className="text-sm text-[#2E284A] bg-amber-50 border border-amber-100 rounded-lg px-3 py-2"
                        >
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Next Steps */}
                {aiSummary.nextSteps?.length > 0 && (
                  <div>
                    <p className="text-xs font-semibold text-[#5B5282] uppercase tracking-wide flex items-center gap-1.5 mb-2">
                      <ArrowRight size={14} />
                      Suggested Next Steps
                    </p>
                    <ul className="space-y-1.5">
                      {aiSummary.nextSteps.map((step, idx) => (
                        <li
                          key={idx}
                          className="text-sm text-[#2E284A] bg-white border border-[#EAE7F5] rounded-lg px-3 py-2 flex items-start gap-2"
                        >
                          <span className="text-[#6D4AFF] font-semibold">
                            {idx + 1}.
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-[#EAE7F5]">
              <button
                type="button"
                onClick={handleGenerateAiSummary}
                disabled={aiLoading}
                className="px-3.5 py-2 rounded-lg border border-[#DCD6EE] text-[#5B5282] hover:bg-[#F6F5FB] disabled:opacity-60 text-sm font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw
                  size={14}
                  className={aiLoading ? "animate-spin" : ""}
                />
                Regenerate
              </button>

              <button
                type="button"
                onClick={() => setAiOpen(false)}
                className="px-4 py-2 rounded-lg bg-[#6D4AFF] hover:bg-[#5A38EB] text-white text-sm font-medium cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export default Board;
