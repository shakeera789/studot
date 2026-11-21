
export default function ContactPage() {
  return (
    <main className="min-h-screen bg-white px-6 py-16 text-gray-800">
      <div className="mx-auto max-w-4xl">
        <h1 className="mb-6 text-4xl font-bold text-sky-600">
          Contact Us
        </h1>

        <p className="mb-8 text-lg leading-8">
          Have questions about our courses, training programs, or enrollment?
          We are here to help.
        </p>

        <h2 className="mb-3 text-2xl font-semibold text-sky-600">
          Get in Touch
        </h2>

        <p className="mb-4 leading-8">
          For course enquiries, enrollment support, and general questions,
          please contact the Studot team.
        </p>

        <div className="space-y-4 rounded-2xl bg-sky-50 p-6">
          <p><strong>Brand:</strong> Studot</p>
          <p><strong>Email:</strong> helpstudot@gmail.com</p>
          <p><strong>Location:</strong> Andhra Pradesh, India</p>
          <p><strong>Website:</strong> https://studot.vercel.app</p>
        </div>

        <p className="mt-8 leading-8">
          We aim to respond to enquiries as soon as possible.
        </p>
      </div>
    </main>
  );
}
