import Image from "next/image";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col justify-center px-6 py-12">
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <header className="mb-6">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950">
            Email Forensics
          </h1>
          <p className="mt-2 text-sm leading-6 text-zinc-600">
            Paste a complete raw email to begin a threat analysis.
          </p>
        </header>

        <form className="flex flex-col gap-4">
          <label htmlFor="raw-email" className="font-medium text-zinc-900">
            Raw email
          </label>
          <textarea
            id="raw-email"
            name="raw-email"
            rows={12}
            placeholder="Paste the complete email, including headers and body, here..."
            className="w-full resize-y rounded-lg border border-zinc-300 px-4 py-3 text-sm text-zinc-950 outline-none placeholder:text-zinc-400 focus:border-zinc-600 focus:ring-2 focus:ring-zinc-200"
          />
          <button
            type="button"
            className="self-start rounded-lg bg-zinc-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-700"
          >
            Analyze Email
          </button>
        </form>
      </section>
    </main>
  );
}
