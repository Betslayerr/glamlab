function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">GlamLab</h1>
            <p className="text-sm text-slate-500">
              Smart scheduling system for nail salons
            </p>
          </div>

          <button className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
            New Appointment
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Today&apos;s Appointments</p>
            <h2 className="mt-2 text-3xl font-bold">18</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Expected Revenue</p>
            <h2 className="mt-2 text-3xl font-bold">$1,240</h2>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">Checked In</p>
            <h2 className="mt-2 text-3xl font-bold">5</h2>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Appointment Board</h2>
              <p className="text-sm text-slate-500">
                A clean one-screen view for today&apos;s salon workflow.
              </p>
            </div>

            <span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-700">
              Live Day View
            </span>
          </div>

          <div className="flex h-[420px] items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50">
            <p className="text-slate-500">
              Calendar board will be built here next.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;