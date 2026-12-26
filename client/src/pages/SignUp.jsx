import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Layers } from "lucide-react";
import { useAuth } from "../context/AuthProvider";

function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      await register(name, email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to create account. Try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F5FB] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg border border-[#E2DCF2] p-8">
        <div className="flex items-center justify-center gap-2 mb-8">
          <div className="bg-[#6D4AFF] p-2 rounded-lg">
            <Layers className="text-white" size={25} />
          </div>
          <h1 className="text-2xl font-bold text-[#2E284A]">CollabBoard</h1>
        </div>

        <h2 className="text-2xl font-bold text-[#2E284A] text-center">
          Create your account
        </h2>

        <p className="text-[#6E6591] text-center mt-2 mb-6">
          Start organizing your work today
        </p>

        {error && (
          <div className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#2E284A] mb-2">
              Full name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full border border-[#DCD6EE] rounded-lg px-4 py-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF] focus:border-[#6D4AFF]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2E284A] mb-2">
              Email address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full border border-[#DCD6EE] rounded-lg px-4 py-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF] focus:border-[#6D4AFF]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2E284A] mb-2">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full border border-[#DCD6EE] rounded-lg px-4 py-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF] focus:border-[#6D4AFF]"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#2E284A] mb-2">
              Confirm password
            </label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm your password"
              className="w-full border border-[#DCD6EE] rounded-lg px-4 py-3 text-[#2E284A] placeholder:text-[#9890B5] outline-none focus:ring-2 focus:ring-[#6D4AFF] focus:border-[#6D4AFF]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#6D4AFF] hover:bg-[#5A38EB] disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition cursor-pointer"
          >
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p className="text-center text-sm text-[#6E6591] mt-6">
          Already have an account?{" "}
          <Link to="/login" className="text-[#6D4AFF] font-semibold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export default Signup;
