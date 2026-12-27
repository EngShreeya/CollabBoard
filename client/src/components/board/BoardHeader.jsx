import { ArrowLeft, Users, Trash2, Sparkles } from "lucide-react";

const ROLE_STYLES = {
  owner: "bg-[#EAE7F5] text-[#6D4AFF]",
  member: "bg-emerald-50 text-emerald-700",
  viewer: "bg-slate-100 text-slate-600",
};

function BoardHeader({
  boardTitle,
  role,
  onBack,
  onOpenMembers,
  onOpenAiSummary,
  onDeleteBoard,
}) {
  return (
    <header className="bg-white border-b border-[#E2DCF2] px-5 md:px-6 py-4 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 md:gap-4 min-w-0">
        <button
          onClick={onBack}
          title="Back to dashboard"
          className="p-2 text-[#5B5282] hover:bg-[#F1EEFA] hover:text-[#6D4AFF] rounded-lg transition cursor-pointer shrink-0"
        >
          <ArrowLeft size={20} />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg md:text-xl font-bold text-[#2E284A] truncate">
              {boardTitle || "Project Board"}
            </h1>

            {role && (
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full capitalize ${
                  ROLE_STYLES[role] || ROLE_STYLES.viewer
                }`}
              >
                {role}
              </span>
            )}
          </div>
          <p className="text-xs text-[#6E6591]">
            {role === "viewer"
              ? "Read-only access"
              : "Drag cards to organize your workflow"}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          onClick={onOpenAiSummary}
          className="flex items-center gap-2 text-sm font-medium bg-[#6D4AFF] text-white px-3 py-2 rounded-lg hover:bg-[#5A38EB] transition cursor-pointer"
        >
          <Sparkles size={17} />
          <span className="hidden sm:inline">AI Summary</span>
        </button>

        <button
          onClick={onOpenMembers}
          className="flex items-center gap-2 text-sm font-medium text-[#2E284A] border border-[#DCD6EE] px-3 py-2 rounded-lg hover:bg-[#F6F5FB] hover:text-[#6D4AFF] transition cursor-pointer"
        >
          <Users size={17} />
          <span className="hidden sm:inline">Members</span>
        </button>

        {role === "owner" && (
          <button
            onClick={onDeleteBoard}
            title="Delete board"
            className="p-2 text-[#8E86AD] hover:bg-rose-50 hover:text-rose-600 rounded-lg transition cursor-pointer"
          >
            <Trash2 size={18} />
          </button>
        )}
      </div>
    </header>
  );
}

export default BoardHeader;
