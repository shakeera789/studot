
"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  async function handleReset(e) {
    e.preventDefault();
    setMessage("Updating password...");

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Password updated successfully! You can now login.");

    setTimeout(() => {
      window.location.href = "/login";
    }, 2000);
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-sky-50 px-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-lg">
        <h1 className="text-3xl font-bold text-sky-600 text-center">
          Studot
        </h1>

        <p className="text-center text-gray-500 mt-2">
          Beyond Degree
        </p>

        <h2 className="text-2xl font-semibold text-center mt-8">
          Reset Password
        </h2>

        <form onSubmit={handleReset} className="mt-6 space-y-4">
          <input
            type="password"
            placeholder="Enter New Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            className="w-full p-3 border rounded-lg"
          />

          <button
            type="submit"
            className="w-full bg-sky-500 text-white py-3 rounded-lg font-semibold hover:bg-sky-600"
          >
            Update Password
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          {message}
        </p>
      </div>
    </main>
  );
}
