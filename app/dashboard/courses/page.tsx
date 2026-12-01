"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

type Enrollment = {
  id: string;
  course: string;
  payment_status: string;
  created_at: string;
};

export default function MyCoursesPage() {
  const [courses, setCourses] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadCourses() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        window.location.href = "/login";
        return;
      }

      const { data, error } = await supabase
        .from("student_enrollments")
        .select("id, course, payment_status, created_at")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Could not load courses:", error.message);
      } else {
        setCourses(data || []);
      }

      setLoading(false);
    }

    loadCourses();
  }, []);

  return (
    <main className="min-h-screen bg-sky-50 px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <a href="/dashboard" className="text-sky-700 hover:underline">
          ← Back to Dashboard
        </a>

        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          My Courses
        </h1>
        <p className="mt-2 text-slate-600">
          View your course enrollments and payment status.
        </p>

        {loading ? (
          <p className="mt-8 text-slate-600">Loading your courses...</p>
        ) : courses.length === 0 ? (
          <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            <p className="font-semibold text-slate-800">
              No course enrollments found.
            </p>
            <a
              href="/enroll"
              className="mt-4 inline-block rounded-xl bg-sky-500 px-5 py-3 font-semibold text-white"
            >
              Explore Courses
            </a>
          </div>
        ) : (
          <div className="mt-8 grid gap-4">
            {courses.map((course) => (
              <div
                key={course.id}
                className="rounded-2xl bg-white p-6 shadow-sm"
              >
                <h2 className="text-lg font-bold text-slate-900">
                  {course.course}
                </h2>
                <p className="mt-3 text-sm text-slate-600">
                  Payment status:{" "}
                  <span className="font-semibold">{course.payment_status}</span>
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Enrolled on:{" "}
                  {new Date(course.created_at).toLocaleDateString("en-IN")}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}