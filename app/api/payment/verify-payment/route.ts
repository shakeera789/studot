
import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import Razorpay from "razorpay";
import { createHmac, timingSafeEqual } from "crypto";

export const runtime = "nodejs";

async function updateGoogleSheet(
  studentId: string,
  userId: string,
  paymentId: string
) {
  const scriptUrl =
    "https://script.google.com/macros/s/AKfycbzTv9Y0ARBDdz6aX0cFDnUG1dBL8h29Ozd9zMWoq0W_D51csrfXgvyu2_-7m7l0jTlUWQ/exec";

  const secret = process.env.APPS_SCRIPT_PAYMENT_SECRET;

  if (!secret) {
    throw new Error("Google Sheets payment configuration is missing.");
  }

  const response = await fetch(scriptUrl, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8",
    },
    body: JSON.stringify({
      action: "updatePayment",
      studentId,
      userId,
      paymentId,
      secret,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Google Sheets request failed.");
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.error || "Google Sheets update failed.");
  }
}

async function verifyCapturedPayment(
  paymentId: string,
  orderId: string,
  keyId: string,
  keySecret: string
) {
  const razorpay = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  const payment = await razorpay.payments.fetch(paymentId);

  return (
    payment.order_id === orderId &&
    payment.status === "captured" &&
    payment.amount === 300000 &&
    payment.currency === "INR"
  );
}

async function getWhatsAppGroup(adminClient: any, course: string) {
  const { data, error } = await adminClient
    .from("course_whatsapp_groups")
    .select("group_name, invite_link")
    .eq("course", course)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("WhatsApp group lookup error:", error);
    return null;
  }

  return data;
}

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

    const {
      enrollmentId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await request.json();

    if (!enrollmentId || !razorpay_order_id || !razorpay_payment_id) {
      return NextResponse.json(
        { error: "Payment details are incomplete." },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const publishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const keyId = process.env.RAZORPAY_KEY_ID!;
    const keySecret = process.env.RAZORPAY_KEY_SECRET!;

    const authClient = createClient(supabaseUrl, publishableKey);

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return NextResponse.json(
        { error: "Invalid login session." },
        { status: 401 }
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
        .select("*")
        .eq("id", enrollmentId)
        .eq("user_id", user.id)
        .eq("razorpay_order_id", razorpay_order_id)
        .maybeSingle();

    if (enrollmentError || !enrollment) {
      return NextResponse.json(
        { error: "Enrollment not found." },
        { status: 404 }
      );
    }

    // Already-paid payment: verify directly with Razorpay
    // and retry Google Sheets without requiring the old signature.
    if (enrollment.payment_status === "Paid") {
      if (enrollment.razorpay_payment_id !== razorpay_payment_id) {
        return NextResponse.json(
          { error: "Payment ID does not match this enrollment." },
          { status: 400 }
        );
      }

      const isCaptured = await verifyCapturedPayment(
        razorpay_payment_id,
        razorpay_order_id,
        keyId,
        keySecret
      );

      if (!isCaptured) {
        return NextResponse.json(
          { error: "Payment could not be confirmed with Razorpay." },
          { status: 400 }
        );
      }

      const whatsappGroup = await getWhatsAppGroup(
        adminClient,
        enrollment.course
      );

      try {
        await updateGoogleSheet(
          enrollment.student_id,
          user.id,
          razorpay_payment_id
        );

        return NextResponse.json({
          success: true,
          sheetsSynced: true,
          whatsappGroup,
          message: "Payment already verified and Google Sheets updated.",
        });
      } catch (sheetError) {
        console.error("Google Sheets sync error:", sheetError);

        return NextResponse.json({
          success: true,
          sheetsSynced: false,
          whatsappGroup,
          message: "Payment is verified. Google Sheets sync needs attention.",
        });
      }
    }

    if (enrollment.payment_status !== "Pending") {
      return NextResponse.json(
        { error: "Enrollment is not awaiting payment." },
        { status: 400 }
      );
    }

    // New payment: signature verification is compulsory.
    if (
      !razorpay_signature ||
      !/^[a-fA-F0-9]{64}$/.test(razorpay_signature)
    ) {
      return NextResponse.json(
        { error: "Payment signature is missing or invalid." },
        { status: 400 }
      );
    }

    const expectedSignature = createHmac("sha256", keySecret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const signatureBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
      signatureBuffer.length !== receivedBuffer.length ||
      !timingSafeEqual(signatureBuffer, receivedBuffer)
    ) {
      return NextResponse.json(
        { error: "Payment signature verification failed." },
        { status: 400 }
      );
    }

    const isCaptured = await verifyCapturedPayment(
      razorpay_payment_id,
      razorpay_order_id,
      keyId,
      keySecret
    );

    if (!isCaptured) {
      return NextResponse.json(
        { error: "Payment is not successfully captured." },
        { status: 400 }
      );
    }

    const { data: updatedEnrollment, error: updateError } =
      await adminClient
        .from("student_enrollments")
        .update({
          payment_status: "Paid",
          razorpay_payment_id,
          verified_at: new Date().toISOString(),
        })
        .eq("id", enrollmentId)
        .eq("user_id", user.id)
        .eq("payment_status", "Pending")
        .select("id")
        .maybeSingle();

    if (updateError) {
      throw new Error("Could not update payment status.");
    }

    if (!updatedEnrollment) {
      throw new Error("Enrollment payment status could not be confirmed.");
    }

    const whatsappGroup = await getWhatsAppGroup(
      adminClient,
      enrollment.course
    );

    // Supabase is updated. Now synchronize Google Sheets.
    try {
      await updateGoogleSheet(
        enrollment.student_id,
        user.id,
        razorpay_payment_id
      );

      return NextResponse.json({
        success: true,
        sheetsSynced: true,
        whatsappGroup,
        message: "Payment verified and Google Sheets updated.",
      });
    } catch (sheetError) {
      console.error("Google Sheets sync error:", sheetError);

      return NextResponse.json({
        success: true,
        sheetsSynced: false,
        whatsappGroup,
        message: "Payment verified, but Google Sheets needs a sync retry.",
      });
    }
  } catch (error) {
    console.error("Payment verification error:", error);

    return NextResponse.json(
      {
        error: "Unable to verify payment. Please contact helpstudot@gmail.com.",
      },
      { status: 500 }
    );
  }
}
