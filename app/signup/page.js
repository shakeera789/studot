
"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";
export default function Signup() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  
  
  
  async function handleSignup(e) {
  e.preventDefault();

  
  console.log("Signup started");

const { data, error } = await supabase.auth.signUp({
    email,
    password,
   
    options: {
  
        emailRedirectTo: "https://studot.vercel.app/home",
  data: {
    full_name: name,
  },
},
  });
console.log("Signup response:", data, error);
  if (error) {
    alert(error.message);
    return;
  }

  if (data.session) {
    window.location.href = "/home";
  } else {
    alert("Registration successful! Please check your email to verify your account.");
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
          Create Your Account
        </h2>

        <form onSubmit={handleSignup} className="mt-6 space-y-4">
          <input
            type="text"
            placeholder="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full p-3 border rounded-lg"
          />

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
            placeholder="Create Password"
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
            Sign Up
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-6">
          Already have an account?{" "}
          <a href="/login" className="text-sky-600 font-semibold">
            Login
          </a>
        </p>
      </div>
    </main>
  );
}
