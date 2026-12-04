
"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";
export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  
async function handleLogin(e) {
  e.preventDefault();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    alert(error.message);
    return;
  }

  if (data.session) {
  const { data: paidEnrollment, error } = await supabase
    .from("student_enrollments")
    .select("id")
    .eq("user_id", data.session.user.id)
    .eq("payment_status", "Paid")
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Could not check payment status:", error.message);
    window.location.href = "/home";
  } else if (paidEnrollment) {
    window.location.href = "/dashboard";
  } else {
    window.location.href = "/home";
  }
  }
}

async function handleForgotPassword() {
  if (!email) {
    alert("Please enter your email address first.");
    return;
  }

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });

  if (error) {
    alert(error.message);
  } else {
    alert("Password recovery email sent! Please check your inbox.");
  }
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
          Welcome Back!
        </h2>

        <p className="text-center text-gray-500 mt-2">
          Login to continue your learning journey.
        </p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full p-3 border rounded-lg"
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full p-3 border rounded-lg"
          />
<p className="text-right">
  <button
    type="button"
    onClick={handleForgotPassword}
    className="text-sm text-sky-600 font-semibold"
  >
    Forgot Password?
  </button>
</p>
          <button
            type="submit"
            className="w-full bg-sky-500 text-white py-3 rounded-lg font-semibold hover:bg-sky-600"
          >
            Login
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Don't have an account?{" "}
          <a href="/signup" className="text-sky-600 font-semibold">
            Sign Up
          </a>
        </p>
      </div>
    </main>
  );
}
