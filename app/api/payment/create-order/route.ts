
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Razorpay from "razorpay";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json(
        { error: "Please log in first." },
        { status: 401 }
      );
    }

    const token = authHeader.slice(7);
    const body = await request.json();
    const course = body.course;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const publishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    const keyId = process.env.RAZORPAY_KEY_ID!;
    const keySecret = process.env.RAZORPAY_KEY_SECRET!;

    if (
      !supabaseUrl ||
      !publishableKey ||
      !serviceRoleKey ||
      !keyId ||
      !keySecret
    ) {
      throw new Error("Payment configuration is incomplete.");
    }

    const authClient = createClient(
      supabaseUrl,
      publishableKey
    );

    const { data: { user }, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid login session." },
        { status: 401 }
      );
    }

    if (typeof course !== "string" || !course.trim()) {
      return NextResponse.json(
        { error: "Please select a valid course." },
        { status: 400 }
      );
    }

    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { data: enrollment, error: enrollmentError } =
      await adminClient
        .from("student_enrollments")
        .select("id")
        .eq("user_id", user.id)
        .eq("course", course)
        .eq("payment_status", "Pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (enrollmentError || !enrollment) {
      return NextResponse.json(
        { error: "Pending enrollment not found. Please enroll again." },
        { status: 404 }
      );
    }

    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const order = await razorpay.orders.create({
      amount: 300000,
      currency: "INR",
      receipt: enrollment.id,
      notes: {
        user_id: user.id,
        course: course,
      },
    });

    const { error: updateError } = await adminClient
      .from("student_enrollments")
      .update({
        razorpay_order_id: order.id,
      })
      .eq("id", enrollment.id);

    if (updateError) {
      throw new Error("Could not save payment order.");
    }

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: keyId,
      enrollmentId: enrollment.id,
    });
  } 
  catch (error: any) {
  console.error("Payment order error:", {
    message: error?.message,
    statusCode: error?.statusCode,
    description: error?.error?.description,
    code: error?.error?.code,
  });

  return NextResponse.json(
    {
      error: error?.error?.description || error?.message || JSON.stringify(error) || "Unable to create payment order.",
    },
    { status: 500 }
  );
}
}