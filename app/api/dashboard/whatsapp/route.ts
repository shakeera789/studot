import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.replace(/^Bearer\s+/i, "");

    if (!token) {
      return NextResponse.json(
        { error: "Please log in to continue." },
        { status: 401 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      return NextResponse.json(
        { error: "Server configuration is incomplete." },
        { status: 500 }
      );
    }

    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const {
      data: { user },
      error: authError,
    } = await adminClient.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Your session is invalid. Please log in again." },
        { status: 401 }
      );
    }

    const { data: enrollments, error: enrollmentError } =
      await adminClient
        .from("student_enrollments")
        .select("course")
        .eq("user_id", user.id)
        .eq("payment_status", "Paid");

    if (enrollmentError) {
      console.error("Enrollment lookup error:", enrollmentError);
      return NextResponse.json(
        { error: "Unable to check your paid courses." },
        { status: 500 }
      );
    }

    const paidCourses = [
      ...new Set((enrollments || []).map((item) => item.course)),
    ];

    if (paidCourses.length === 0) {
      return NextResponse.json({ groups: [] });
    }

    const { data: groups, error: groupError } = await adminClient
      .from("course_whatsapp_groups")
      .select("course, group_name, invite_link")
      .in("course", paidCourses)
      .eq("is_active", true);

    if (groupError) {
      console.error("WhatsApp group lookup error:", groupError);
      return NextResponse.json(
        { error: "Unable to load your WhatsApp groups." },
        { status: 500 }
      );
    }

    return NextResponse.json({ groups: groups || [] });
  } catch (error) {
    console.error("WhatsApp dashboard API error:", error);

    return NextResponse.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}