import mongoose from "mongoose";

const boardMembershipSchema = new mongoose.Schema(
  {
    board: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Board",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: ["owner", "member", "viewer"],
      required: true,
      default: "viewer",
    },
  },
  { timestamps: true }
);

// One user can have only one membership role per board
boardMembershipSchema.index({ board: 1, user: 1 }, { unique: true });

const BoardMembership = mongoose.model(
  "BoardMembership",
  boardMembershipSchema
);

export default BoardMembership;
