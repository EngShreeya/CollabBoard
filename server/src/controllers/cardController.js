import mongoose from "mongoose";
import List from "../models/List.js";
import Card from "../models/Card.js";

// POST /api/boards/:boardId/lists/:listId/cards — owner, member
export const createCard = async (req, res) => {
  try {
    const { boardId, listId } = req.params;
    const { title, description = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(listId)) {
      return res.status(400).json({ message: "Invalid list ID" });
    }

    if (!title?.trim()) {
      return res.status(400).json({ message: "Card title is required" });
    }

    const list = await List.findOne({ _id: listId, board: boardId });
    if (!list) {
      return res.status(404).json({ message: "List not found on this board" });
    }

    const lastCard = await Card.findOne({ list: listId, board: boardId }).sort({
      position: -1,
    });
    const nextPosition = lastCard ? lastCard.position + 1 : 0;

    const card = await Card.create({
      title: title.trim(),
      description: description.trim(),
      list: listId,
      board: boardId,
      position: nextPosition,
    });

    res.status(201).json({
      card: {
        id: card._id,
        title: card.title,
        description: card.description,
        position: card.position,
        listId: card.list,
        assignee: card.assignee,
      },
    });
  } catch (error) {
    console.error("Create card error:", error);
    res.status(500).json({ message: "Failed to create card" });
  }
};

// PATCH /api/boards/:boardId/cards/:cardId — owner, member
export const updateCard = async (req, res) => {
  try {
    const { boardId, cardId } = req.params;
    const { title, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(cardId)) {
      return res.status(400).json({ message: "Invalid card ID" });
    }

    const updates = {};
    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: "Card title cannot be empty" });
      }
      updates.title = title.trim();
    }
    if (description !== undefined) {
      updates.description = description.trim();
    }

    const card = await Card.findOneAndUpdate(
      { _id: cardId, board: boardId },
      updates,
      { new: true, runValidators: true }
    );

    if (!card) {
      return res.status(404).json({ message: "Card not found on this board" });
    }

    res.status(200).json({
      card: {
        id: card._id,
        title: card.title,
        description: card.description,
        position: card.position,
        listId: card.list,
        assignee: card.assignee,
      },
    });
  } catch (error) {
    console.error("Update card error:", error);
    res.status(500).json({ message: "Failed to update card" });
  }
};

// DELETE /api/boards/:boardId/cards/:cardId — owner, member
export const deleteCard = async (req, res) => {
  try {
    const { boardId, cardId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(cardId)) {
      return res.status(400).json({ message: "Invalid card ID" });
    }

    const card = await Card.findOneAndDelete({ _id: cardId, board: boardId });
    if (!card) {
      return res.status(404).json({ message: "Card not found on this board" });
    }

    res.status(200).json({ message: "Card deleted successfully" });
  } catch (error) {
    console.error("Delete card error:", error);
    res.status(500).json({ message: "Failed to delete card" });
  }
};

// PATCH /api/boards/:boardId/cards/:cardId/move — owner, member
export const moveCard = async (req, res) => {
  try {
    const { boardId, cardId } = req.params;
    const { targetListId, targetPosition } = req.body;

    if (
      !mongoose.Types.ObjectId.isValid(cardId) ||
      !mongoose.Types.ObjectId.isValid(targetListId)
    ) {
      return res.status(400).json({ message: "Invalid card or target list ID" });
    }

    const movingCard = await Card.findOne({ _id: cardId, board: boardId });
    if (!movingCard) {
      return res.status(404).json({ message: "Card not found on this board" });
    }

    const targetList = await List.findOne({
      _id: targetListId,
      board: boardId,
    });
    if (!targetList) {
      return res
        .status(404)
        .json({ message: "Target list not found on this board" });
    }

    const sourceListId = String(movingCard.list);
    const sameList = sourceListId === String(targetListId);

    // Get target list cards without the moving card
    const targetCards = await Card.find({
      board: boardId,
      list: targetListId,
      _id: { $ne: movingCard._id },
    }).sort({ position: 1, createdAt: 1 });

    // Clamp target position inside valid array bounds
    const insertIndex =
      typeof targetPosition === "number" && targetPosition >= 0
        ? Math.min(targetPosition, targetCards.length)
        : targetCards.length;

    targetCards.splice(insertIndex, 0, movingCard);

    const bulkOps = targetCards.map((card, index) => ({
      updateOne: {
        filter: { _id: card._id },
        update: { $set: { list: targetListId, position: index } },
      },
    }));

    // Re-index source list if card moved across lists
    if (!sameList) {
      const sourceCards = await Card.find({
        board: boardId,
        list: sourceListId,
        _id: { $ne: movingCard._id },
      }).sort({ position: 1, createdAt: 1 });

      sourceCards.forEach((card, index) => {
        bulkOps.push({
          updateOne: {
            filter: { _id: card._id },
            update: { $set: { position: index } },
          },
        });
      });
    }

    if (bulkOps.length > 0) {
      await Card.bulkWrite(bulkOps);
    }

    res.status(200).json({
      message: "Card moved successfully",
      card: {
        id: movingCard._id,
        listId: targetListId,
        position: insertIndex,
      },
    });
  } catch (error) {
    console.error("Move card error:", error);
    res.status(500).json({ message: "Failed to move card" });
  }
};
