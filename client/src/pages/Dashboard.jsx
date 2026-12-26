import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Plus,
  Search,
  Bell,
  Settings,
  Users,
  Layers,
  LogOut,
} from "lucide-react";

import BoardCard from "../components/dashboards/BoardCard.jsx";
import Modal from "../components/common/Modal.jsx";
import api from "../services/api";
import { useAuth } from "../context/AuthProvider.jsx";

const BOARD_COLORS = [
  "bg-[#6D4AFF]",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-sky-500",
];

function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [boards, setBoards] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const fetchBoards = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await api.get("/boards");
        const formatted = res.data.boards.map((b, idx) => ({
          ...b,
          name: b.title,
          description: b.description || `Role: ${b.role}`,
          color: BOARD_COLORS[idx % BOARD_COLORS.length],
        }));
        setBoards(formatted);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load boards");
      } finally {
        setLoading(false);
      }
    };

    fetchBoards();
  }, []);

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setCreating(true);
    try {
      const res = await api.post("/boards", {
        title: newTitle.trim(),
        description: newDescription.trim(),
      });

      const created = res.data.board;
      setBoards((prev) => [
        {
          ...created,
          name: created.title,
          description: created.description || `Role: ${created.role}`,
          color: BOARD_COLORS[prev.length % BOARD_COLORS.length],
        },
        ...prev,
      ]);

      setNewTitle("");
      setNewDescription("");
      setCreateOpen(false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create board");
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const filteredBoards = boards.filter((board) =>
    (board.title || board.name || "")
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase())
  );

  const initials = user?.name ? user.name.charAt(0).toUpperCase() : "U";

  return (
    <div className="min-h-screen bg-[#F6F5FB] flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-[#E2DCF2] p-5 hidden md:flex flex-col">
        <div className="flex items-center gap-2 mb-10">
          <div className="bg-[#6D4AFF] p-2 rounded-lg">
            <Layers className="text-white" size={22} />
          </div>
          <h1 className="text-xl font-bold text-[#2E284A]">CollabBoard</h1>
        </div>

        <p className="text-xs font-semibold text-[#9890B5] mb-4">WORKSPACE</p>

        <button className="flex items-center gap-3 bg-[#EAE7F5] text-[#6D4AFF] p-3 rounded-lg font-medium">
          <LayoutDashboard size={19} />
          Overview
        </button>

        <button className="flex items-center gap-3 text-[#5B5282] hover:bg-[#F6F5FB] p-3 rounded-lg mt-2 transition">
          <Users size={19} />
          Members
        </button>

        <button className="flex items-center gap-3 text-[#5B5282] hover:bg-[#F6F5FB] p-3 rounded-lg mt-2 transition">
          <Settings size={19} />
          Settings
        </button>

        <div className="mt-auto border-t border-[#EAE7F5] pt-5">
          <div className="flex items-center gap-3">
            <div className="bg-[#EAE7F5] text-[#6D4AFF] rounded-full w-10 h-10 flex items-center justify-center font-bold shrink-0">
              {initials}
            </div>

            <div className="min-w-0">
              <p className="font-semibold text-sm text-[#2E284A] truncate">
                {user?.name || "User"}
              </p>
              <p className="text-xs text-[#6E6591] truncate">
                {user?.email || ""}
              </p>
            </div>

            <button
              onClick={handleLogout}
              title="Logout"
              className="ml-auto p-1.5 rounded-lg text-[#8E86AD] hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        {/* Navbar */}
        <header className="bg-white border-b border-[#E2DCF2] px-5 md:px-8 py-4 flex items-center justify-between gap-4">
          <div className="relative w-64 max-w-[60%]">
            <Search
              className="absolute left-3 top-3 text-[#9890B5]"
              size={18}
            />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search boards..."
              className="w-full bg-[#F6F5FB] border border-[#E2DCF2] rounded-lg py-2 pl-10 pr-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF]"
            />
          </div>

          <div className="flex items-center gap-2">
            <button className="p-2 text-[#5B5282] hover:bg-[#F1EEFA] rounded-lg transition">
              <Bell size={20} />
            </button>
            <button
              onClick={handleLogout}
              title="Logout"
              className="md:hidden p-2 text-[#5B5282] hover:bg-rose-50 hover:text-rose-600 rounded-lg transition cursor-pointer"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Dashboard Content */}
        <section className="p-5 md:p-8">
          <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
            <div>
              <h2 className="text-2xl md:text-3xl font-bold text-[#2E284A]">
                Welcome back{user?.name ? `, ${user.name.split(" ")[0]}` : ""}!
              </h2>
              <p className="text-[#6E6591] mt-2">
                Here&apos;s what&apos;s happening with your projects.
              </p>
            </div>

            <button
              onClick={() => setCreateOpen(true)}
              className="flex items-center gap-2 bg-[#6D4AFF] hover:bg-[#5A38EB] text-white px-5 py-3 rounded-lg font-medium transition cursor-pointer"
            >
              <Plus size={19} />
              Create Board
            </button>
          </div>

          {error && (
            <div className="mb-6 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-bold text-[#2E284A]">Your Boards</h3>
            <span className="text-sm text-[#6E6591]">
              {filteredBoards.length} boards
            </span>
          </div>

          {loading ? (
            <p className="text-[#6E6591]">Loading your boards...</p>
          ) : filteredBoards.length === 0 ? (
            <div className="bg-white border border-dashed border-[#C7BFE6] rounded-xl p-10 text-center">
              <p className="text-[#2E284A] font-medium mb-2">No boards found</p>
              <p className="text-sm text-[#6E6591] mb-4">
                Create your first board to start organizing tasks.
              </p>
              <button
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-2 bg-[#6D4AFF] hover:bg-[#5A38EB] text-white px-4 py-2 rounded-lg text-sm font-medium transition cursor-pointer"
              >
                <Plus size={16} />
                Create Board
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredBoards.map((board) => (
                <BoardCard
                  key={board.id}
                  board={board}
                  onClick={() => navigate(`/board/${board.id}`)}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Create Board Modal */}
      {createOpen && (
        <Modal
          title="Create New Board"
          onClose={() => setCreateOpen(false)}
        >
          <form onSubmit={handleCreateBoard} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#2E284A] mb-2">
                Board title
              </label>
              <input
                autoFocus
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Website Redesign"
                className="w-full border border-[#DCD6EE] rounded-lg px-4 py-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#2E284A] mb-2">
                Description (optional)
              </label>
              <textarea
                rows={3}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="What is this board about?"
                className="w-full border border-[#DCD6EE] rounded-lg px-4 py-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF]"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#DCD6EE] text-[#5B5282] hover:bg-[#F6F5FB] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 rounded-lg bg-[#6D4AFF] hover:bg-[#5A38EB] disabled:opacity-60 text-white font-medium cursor-pointer"
              >
                {creating ? "Creating..." : "Create"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default Dashboard;
