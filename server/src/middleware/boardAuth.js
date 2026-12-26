import mongoose from "mongoose";
import BoardMembership from "../models/BoardMembership.js";

export const requireBoardRole = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      const boardId = req.params.boardId || req.body.boardId;

      if (!boardId || !mongoose.Types.ObjectId.isValid(boardId)) {
        return res.status(400).json({ message: "Invalid board ID" });
      }

      const membership = await BoardMembership.findOne({
        board: boardId,
        user: req.user._id,
      });

      if (!membership) {
        return res
          .status(403)
          .json({ message: "Access denied: you are not a member of this board" });
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(membership.role)) {
        return res
          .status(403)
          .json({ message: "Access denied: insufficient permissions" });
      }

      req.membership = membership;
      next();
    } catch (error) {
      console.error("Board auth error:", error);
      res.status(500).json({ message: "Server error checking permissions" });
    }
  };
};
