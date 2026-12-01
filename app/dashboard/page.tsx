
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function DashboardPage() {
  const [studentEmail, setStudentEmail] = useState("");

  useEffect(() => {
    async function loadStudent() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        setStudentEmail(session.user.email || "");
      }
    }

    loadStudent();
  }, []);

  return (
    <main className="min-h-screen bg-sky-50 px-4 py-10">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <img
            src="/studot-logo.png"
            alt="Studot"
            className="h-14 w-auto"
          />

          <h1 className="mt-8 text-3xl font-bold text-slate-900">
            Welcome to Studot!
          </h1>

          <p className="mt-2 text-slate-600">
            Your journey beyond your degree starts here.
          </p>

          <p className="mt-2 text-sm text-sky-700">
            {studentEmail}
          </p>
        </header>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          <div
            onClick={() => (window.location.href = "/dashboard/courses")}
            className="cursor-pointer rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md"
          >
            <h2 className="text-xl font-bold text-slate-900">
              My Courses
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              View your enrolled courses and learning details.
            </p>
          </div>

          <div
            onClick={() => (window.location.href = "/dashboard/whatsapp")}
            className="cursor-pointer rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md"
          >
            <h2 className="text-xl font-bold text-slate-900">
              WhatsApp Groups
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Access your course community.
            </p>
          </div>

          <div
            onClick={() =>
              (window.location.href =
                "mailto:helpstudot@gmail.com?subject=Studot%20Student%20Support")
            }
            className="cursor-pointer rounded-2xl bg-white p-6 shadow-sm transition hover:shadow-md"
          >
            <h2 className="text-xl font-bold text-slate-900">
              Help & Support
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Contact the Studot support team.
            </p>
            <p className="mt-2 text-sm font-semibold text-sky-700">
              helpstudot@gmail.com
            </p>
          </div>

        </section>
      </div>
    </main>
  );
}



