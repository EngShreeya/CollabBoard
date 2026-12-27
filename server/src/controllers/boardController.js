import Board from "../models/Board.js";
import BoardMembership from "../models/BoardMembership.js";
import List from "../models/List.js";
import Card from "../models/Card.js";
import User from "../models/User.js";
import { generateBoardSummary } from "../services/aiService.js";

// GET /api/boards — all boards where current user is a member
export const getMyBoards = async (req, res) => {
  try {
    const memberships = await BoardMembership.find({ user: req.user._id })
      .populate("board")
      .sort({ createdAt: -1 });

    const boards = memberships
      .filter((m) => m.board)
      .map((m) => ({
        id: m.board._id,
        title: m.board.title,
        description: m.board.description,
        role: m.role,
        owner: m.board.owner,
        createdAt: m.board.createdAt,
        updatedAt: m.board.updatedAt,
      }));

    res.status(200).json({ boards });
  } catch (error) {
    console.error("Get boards error:", error);
    res.status(500).json({ message: "Failed to fetch boards" });
  }
};

// POST /api/boards — create board + owner membership + default lists
export const createBoard = async (req, res) => {
  try {
    const { title, description = "" } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ message: "Board title is required" });
    }

    const board = await Board.create({
      title: title.trim(),
      description: description.trim(),
      owner: req.user._id,
    });

    await BoardMembership.create({
      board: board._id,
      user: req.user._id,
      role: "owner",
    });

    // Seed starter lists so a new board feels ready to use
    await List.insertMany([
      { title: "Upcoming", board: board._id, position: 0 },
      { title: "In Progress", board: board._id, position: 1 },
      { title: "Done", board: board._id, position: 2 },
    ]);

    res.status(201).json({
      board: {
        id: board._id,
        title: board.title,
        description: board.description,
        role: "owner",
        owner: board.owner,
        createdAt: board.createdAt,
      },
    });
  } catch (error) {
    console.error("Create board error:", error);
    res.status(500).json({ message: "Failed to create board" });
  }
};

// GET /api/boards/:boardId — board details + lists + nested cards + current role
export const getBoardById = async (req, res) => {
  try {
    const { boardId } = req.params;

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const [lists, cards] = await Promise.all([
      List.find({ board: boardId }).sort({ position: 1, createdAt: 1 }),
      Card.find({ board: boardId }).sort({ position: 1, createdAt: 1 }),
    ]);

    const listsWithCards = lists.map((list) => ({
      id: list._id,
      title: list.title,
      position: list.position,
      cards: cards
        .filter((card) => String(card.list) === String(list._id))
        .map((card) => ({
          id: card._id,
          title: card.title,
          description: card.description,
          position: card.position,
          listId: card.list,
          assignee: card.assignee,
        })),
    }));

    res.status(200).json({
      board: {
        id: board._id,
        title: board.title,
        description: board.description,
        owner: board.owner,
        role: req.membership.role,
      },
      lists: listsWithCards,
    });
  } catch (error) {
    console.error("Get board by id error:", error);
    res.status(500).json({ message: "Failed to fetch board" });
  }
};

// PATCH /api/boards/:boardId — owner only
export const updateBoard = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { title, description } = req.body;

    const updates = {};
    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({ message: "Board title cannot be empty" });
      }
      updates.title = title.trim();
    }
    if (description !== undefined) {
      updates.description = description.trim();
    }

    const board = await Board.findByIdAndUpdate(boardId, updates, {
      new: true,
      runValidators: true,
    });

    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    res.status(200).json({
      board: {
        id: board._id,
        title: board.title,
        description: board.description,
        owner: board.owner,
        role: req.membership.role,
      },
    });
  } catch (error) {
    console.error("Update board error:", error);
    res.status(500).json({ message: "Failed to update board" });
  }
};

// DELETE /api/boards/:boardId — owner only (deletes board, lists, cards, memberships)
export const deleteBoard = async (req, res) => {
  try {
    const { boardId } = req.params;

    const board = await Board.findByIdAndDelete(boardId);
    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    await Promise.all([
      List.deleteMany({ board: boardId }),
      Card.deleteMany({ board: boardId }),
      BoardMembership.deleteMany({ board: boardId }),
    ]);

    res.status(200).json({ message: "Board deleted successfully" });
  } catch (error) {
    console.error("Delete board error:", error);
    res.status(500).json({ message: "Failed to delete board" });
  }
};

// GET /api/boards/:boardId/members — any board member
export const getBoardMembers = async (req, res) => {
  try {
    const { boardId } = req.params;

    const memberships = await BoardMembership.find({ board: boardId }).populate(
      "user",
      "name email"
    );

    const members = memberships
      .filter((m) => m.user)
      .map((m) => ({
        userId: m.user._id,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
      }));

    res.status(200).json({ members });
  } catch (error) {
    console.error("Get members error:", error);
    res.status(500).json({ message: "Failed to fetch members" });
  }
};

// POST /api/boards/:boardId/members — owner only (invite/add by email or update role)
export const addOrUpdateMember = async (req, res) => {
  try {
    const { boardId } = req.params;
    const { email, role } = req.body;

    if (!email?.trim() || !["member", "viewer"].includes(role)) {
      return res
        .status(400)
        .json({ message: "Valid email and role ('member' or 'viewer') are required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ message: "No user found with this email" });
    }

    if (String(user._id) === String(req.user._id)) {
      return res
        .status(400)
        .json({ message: "Owner role cannot be changed here" });
    }

    const membership = await BoardMembership.findOneAndUpdate(
      { board: boardId, user: user._id },
      { role },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    res.status(200).json({
      member: {
        userId: user._id,
        name: user.name,
        email: user.email,
        role: membership.role,
      },
    });
  } catch (error) {
    console.error("Add/update member error:", error);
    res.status(500).json({ message: "Failed to update board member" });
  }
};

// DELETE /api/boards/:boardId/members/:memberId — owner only
export const removeMember = async (req, res) => {
  try {
    const { boardId, memberId } = req.params;

    if (String(memberId) === String(req.user._id)) {
      return res.status(400).json({ message: "Owner cannot remove themselves" });
    }

    const deleted = await BoardMembership.findOneAndDelete({
      board: boardId,
      user: memberId,
    });

    if (!deleted) {
      return res.status(404).json({ message: "Member not found on this board" });
    }

    res.status(200).json({ message: "Member removed successfully" });
  } catch (error) {
    console.error("Remove member error:", error);
    res.status(500).json({ message: "Failed to remove member" });
  }
};

// POST /api/boards/:boardId/ai-summary — any board member
export const getBoardAiSummary = async (req, res) => {
  try {
    const { boardId } = req.params;

    const board = await Board.findById(boardId);
    if (!board) {
      return res.status(404).json({ message: "Board not found" });
    }

    const [lists, cards] = await Promise.all([
      List.find({ board: boardId }).sort({ position: 1, createdAt: 1 }),
      Card.find({ board: boardId }).sort({ position: 1, createdAt: 1 }),
    ]);

    const normalizedCards = cards.map((card) => ({
      title: card.title,
      description: card.description,
      position: card.position,
      listId: card.list,
    }));

    const summary = await generateBoardSummary({
      boardTitle: board.title,
      lists,
      cards: normalizedCards,
    });

    res.status(200).json({ summary });
  } catch (error) {
    console.error("AI summary error:", error);
    res.status(500).json({
      message: "Failed to generate AI summary. Please try again.",
    });
  }
};
