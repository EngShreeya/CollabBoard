import mongoose from "mongoose";
import List from "../models/List.js";
import Card from "../models/Card.js";

// POST /api/boards/:boardId/lists — owner, member
export const createList = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { title } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ message: "List title is required" });
    }

    const lastList = await List.findOne({ board: boardId }).sort({
      position: -1,
    });
    const nextPosition = lastList ? lastList.position + 1 : 0;

    const list = await List.create({
      title: title.trim(),
      board: boardId,
      position: nextPosition,
    });

    res.status(201).json({
      list: {
        id: list._id,
        title: list.title,
        position: list.position,
        cards: [],
      },
    });
  } catch (error) {
    console.error("Create list error:", error);
    res.status(500).json({ message: "Failed to create list" });
  }
};

// PATCH /api/boards/:boardId/lists/:listId — owner, member
export const updateList = async (req, res) => {
  try {
    const { boardId, listId } = req.params;
    const { title } = req.body;

    if (!mongoose.Types.ObjectId.isValid(listId)) {
      return res.status(400).json({ message: "Invalid list ID" });
    }

    if (!title?.trim()) {
      return res.status(400).json({ message: "List title is required" });
    }

    const list = await List.findOneAndUpdate(
      { _id: listId, board: boardId },
      { title: title.trim() },
      { new: true, runValidators: true }
    );

    if (!list) {
      return res.status(404).json({ message: "List not found on this board" });
    }

    res.status(200).json({
      list: {
        id: list._id,
        title: list.title,
        position: list.position,
      },
    });
  } catch (error) {
    console.error("Update list error:", error);
    res.status(500).json({ message: "Failed to update list" });
  }
};

// DELETE /api/boards/:boardId/lists/:listId — owner only
export const deleteList = async (req, res) => {
  try {
    const { boardId, listId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(listId)) {
      return res.status(400).json({ message: "Invalid list ID" });
    }

    const list = await List.findOneAndDelete({ _id: listId, board: boardId });
    if (!list) {
      return res.status(404).json({ message: "List not found on this board" });
    }

    await Card.deleteMany({ list: listId, board: boardId });

    res.status(200).json({ message: "List and its cards deleted successfully" });
  } catch (error) {
    console.error("Delete list error:", error);
    res.status(500).json({ message: "Failed to delete list" });
  }
};
