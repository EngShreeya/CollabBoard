import express from "express";
import protect from "../middleware/auth.js";
import { requireBoardRole } from "../middleware/boardAuth.js";
import {
  getMyBoards,
  createBoard,
  getBoardById,
  updateBoard,
  deleteBoard,
  getBoardMembers,
  addOrUpdateMember,
  removeMember,
  getBoardAiSummary,
} from "../controllers/boardController.js";
import {
  createList,
  updateList,
  deleteList,
} from "../controllers/listController.js";
import {
  createCard,
  updateCard,
  deleteCard,
  moveCard,
} from "../controllers/cardController.js";

const router = express.Router();

// All board routes require authentication
router.use(protect);

// Boards
router.get("/", getMyBoards);
router.post("/", createBoard);

router.get(
  "/:boardId",
  requireBoardRole("owner", "member", "viewer"),
  getBoardById
);
router.patch("/:boardId", requireBoardRole("owner"), updateBoard);
router.delete("/:boardId", requireBoardRole("owner"), deleteBoard);

// AI Summary
router.post(
  "/:boardId/ai-summary",
  requireBoardRole("owner", "member", "viewer"),
  getBoardAiSummary
);

// Members & RBAC
router.get(
  "/:boardId/members",
  requireBoardRole("owner", "member", "viewer"),
  getBoardMembers
);
router.post("/:boardId/members", requireBoardRole("owner"), addOrUpdateMember);
router.delete(
  "/:boardId/members/:memberId",
  requireBoardRole("owner"),
  removeMember
);

// Lists
router.post(
  "/:boardId/lists",
  requireBoardRole("owner", "member"),
  createList
);
router.patch(
  "/:boardId/lists/:listId",
  requireBoardRole("owner", "member"),
  updateList
);
router.delete(
  "/:boardId/lists/:listId",
  requireBoardRole("owner"),
  deleteList
);

// Cards
router.post(
  "/:boardId/lists/:listId/cards",
  requireBoardRole("owner", "member"),
  createCard
);
router.patch(
  "/:boardId/cards/:cardId",
  requireBoardRole("owner", "member"),
  updateCard
);
router.delete(
  "/:boardId/cards/:cardId",
  requireBoardRole("owner", "member"),
  deleteCard
);
router.patch(
  "/:boardId/cards/:cardId/move",
  requireBoardRole("owner", "member"),
  moveCard
);

export default router;
