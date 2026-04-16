import { useEffect, useMemo, useState } from 'react'
import { Field, Form, Formik } from 'formik'

type NutritionEntry = {
  id: string
  name: string
  servings: number
  caloriesPerServing: number
  proteinPerServing: number
  carbsPerServing: number
  fatPerServing: number
  createdAt: number
}

const STORAGE_KEY = 'nutrition_entries_v1'

function formatNumber(value: number) {
  if (!Number.isFinite(value)) return '0'
  const rounded = Math.round(value * 10) / 10
  return Number.isInteger(rounded) ? String(rounded) : String(rounded)
}

function parseOptionalNumber(raw: string) {
  const trimmed = raw.trim()
  if (trimmed === '') return 0
  const n = Number(trimmed)
  return Number.isFinite(n) ? n : NaN
}

function safeId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function formatTime(ts: number) {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

type FormValues = {
  name: string
  servings: string
  calories: string
  protein: string
  carbs: string
  fat: string
}

const INITIAL_FORM_VALUES: FormValues = {
  name: '',
  servings: '1',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
}

export default function App() {
  const [entries, setEntries] = useState<NutritionEntry[]>([])
  const [error, setError] = useState<string>('')

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return

      const parsed = JSON.parse(raw) as unknown
      if (!Array.isArray(parsed)) return

      const cleaned: NutritionEntry[] = parsed
        .map((e) => {
          const obj = e as Partial<NutritionEntry>
          if (!obj || typeof obj !== 'object') return null
          if (typeof obj.id !== 'string') return null
          if (typeof obj.name !== 'string') return null

          const servings =
            typeof obj.servings === 'number' ? obj.servings : Number(obj.servings ?? 0)
          const caloriesPerServing =
            typeof obj.caloriesPerServing === 'number'
              ? obj.caloriesPerServing
              : Number(obj.caloriesPerServing ?? 0)
          const proteinPerServing =
            typeof obj.proteinPerServing === 'number'
              ? obj.proteinPerServing
              : Number(obj.proteinPerServing ?? 0)
          const carbsPerServing =
            typeof obj.carbsPerServing === 'number' ? obj.carbsPerServing : Number(obj.carbsPerServing ?? 0)
          const fatPerServing =
            typeof obj.fatPerServing === 'number' ? obj.fatPerServing : Number(obj.fatPerServing ?? 0)
          const createdAt =
            typeof obj.createdAt === 'number' ? obj.createdAt : Number(obj.createdAt ?? Date.now())

          const allFinite =
            Number.isFinite(servings) &&
            Number.isFinite(caloriesPerServing) &&
            Number.isFinite(proteinPerServing) &&
            Number.isFinite(carbsPerServing) &&
            Number.isFinite(fatPerServing) &&
            Number.isFinite(createdAt)

          if (!allFinite) return null

          return {
            id: obj.id,
            name: obj.name,
            servings: servings > 0 ? servings : 1,
            caloriesPerServing: Math.max(0, caloriesPerServing),
            proteinPerServing: Math.max(0, proteinPerServing),
            carbsPerServing: Math.max(0, carbsPerServing),
            fatPerServing: Math.max(0, fatPerServing),
            createdAt,
          } satisfies NutritionEntry
        })
        .filter((x): x is NutritionEntry => x !== null)

      setEntries(cleaned)
    } catch {
      //
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries))
    } catch {
      //
    }
  }, [entries])

  const totals = useMemo(() => {
    return entries.reduce(
      (acc, e) => {
        const servings = e.servings || 1
        acc.calories += e.caloriesPerServing * servings
        acc.protein += e.proteinPerServing * servings
        acc.carbs += e.carbsPerServing * servings
        acc.fat += e.fatPerServing * servings
        return acc
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    )
  }, [entries])

  function deleteEntry(id: string) {
    setEntries((prev) => prev.filter((e) => e.id !== id))
  }

  function resetAll() {
    setEntries([])
  }

  const todayLabel = useMemo(() => {
    try {
      return new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      })
    } catch {
      return ''
    }
  }, [])

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <div className="mx-auto w-full max-w-5xl px-4 py-8">
        <header className="mb-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--social-bg)] px-3 py-1">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <span className="text-sm text-[var(--text-h)]">Nutrition logger</span>
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[var(--text-h)] sm:text-4xl">
                Recipe Nutrition Tracker
              </h1>
              <p className="mt-2 text-sm text-[var(--text)] opacity-80">{todayLabel}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 shadow-sm">
                <div className="text-xs text-[var(--text)] opacity-80">Calories</div>
                <div className="mt-1 text-lg font-semibold text-[var(--text-h)]">
                  {formatNumber(totals.calories)}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 shadow-sm">
                <div className="text-xs text-[var(--text)] opacity-80">Protein (g)</div>
                <div className="mt-1 text-lg font-semibold text-[var(--text-h)]">
                  {formatNumber(totals.protein)}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 shadow-sm">
                <div className="text-xs text-[var(--text)] opacity-80">Carbs (g)</div>
                <div className="mt-1 text-lg font-semibold text-[var(--text-h)]">
                  {formatNumber(totals.carbs)}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 shadow-sm">
                <div className="text-xs text-[var(--text)] opacity-80">Fat (g)</div>
                <div className="mt-1 text-lg font-semibold text-[var(--text-h)]">
                  {formatNumber(totals.fat)}
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="grid grid-cols-1 gap-4 lg:grid-cols-5 lg:items-start">
          <section className="lg:col-span-2">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-[var(--text-h)]">Add a food</h2>
              <p className="mt-1 text-sm text-[var(--text)] opacity-80">
                Enter nutrition per serving and set how many servings you had.
              </p>

              {error ? (
                <div className="mt-4 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] px-4 py-3 text-sm text-[var(--text-h)]">
                  {error}
                </div>
              ) : null}

              <Formik<FormValues>
                initialValues={INITIAL_FORM_VALUES}
                onSubmit={(values, actions) => {
                  setError('')

                  const name = values.name.trim()
                  if (!name) {
                    setError('Food name is required.')
                    actions.setSubmitting(false)
                    return
                  }

                  const servings = parseOptionalNumber(values.servings)
                  if (!Number.isFinite(servings) || servings <= 0) {
                    setError('Servings must be a number greater than 0.')
                    actions.setSubmitting(false)
                    return
                  }

                  const caloriesPerServing = parseOptionalNumber(values.calories)
                  const proteinPerServing = parseOptionalNumber(values.protein)
                  const carbsPerServing = parseOptionalNumber(values.carbs)
                  const fatPerServing = parseOptionalNumber(values.fat)

                  const valuesToCheck = [
                    caloriesPerServing,
                    proteinPerServing,
                    carbsPerServing,
                    fatPerServing,
                  ]
                  if (valuesToCheck.some((v) => !Number.isFinite(v) || v < 0)) {
                    setError('Nutrition values must be numbers >= 0.')
                    actions.setSubmitting(false)
                    return
                  }

                  const entry: NutritionEntry = {
                    id: safeId(),
                    name,
                    servings,
                    caloriesPerServing,
                    proteinPerServing,
                    carbsPerServing,
                    fatPerServing,
                    createdAt: Date.now(),
                  }

                  setEntries((prev) => [entry, ...prev])
                  actions.resetForm()
                  setError('')
                  actions.setSubmitting(false)
                }}
              >
                {({ resetForm, isSubmitting }) => (
                  <Form className="mt-5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="block text-sm font-medium text-[var(--text-h)]">
                          Food name
                          <Field
                            name="name"
                            as="input"
                            className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm text-[var(--text-h)] placeholder:text-[var(--text)] opacity-80 outline-none transition focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-border)]"
                            placeholder="e.g., Chicken bowl"
                            autoComplete="off"
                          />
                        </label>
                      </div>

                      <label className="block text-sm font-medium text-[var(--text-h)]">
                        Servings
                        <Field
                          name="servings"
                          as="input"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.1"
                          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm text-[var(--text-h)] placeholder:text-[var(--text)] opacity-80 outline-none transition focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-border)]"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[var(--text-h)]">
                        Calories (per serving)
                        <Field
                          name="calories"
                          as="input"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="1"
                          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm text-[var(--text-h)] placeholder:text-[var(--text)] opacity-80 outline-none transition focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-border)]"
                          placeholder="e.g., 420"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[var(--text-h)]">
                        Protein (g)
                        <Field
                          name="protein"
                          as="input"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.1"
                          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm text-[var(--text-h)] placeholder:text-[var(--text)] opacity-80 outline-none transition focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-border)]"
                          placeholder="e.g., 35"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[var(--text-h)]">
                        Carbs (g)
                        <Field
                          name="carbs"
                          as="input"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.1"
                          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm text-[var(--text-h)] placeholder:text-[var(--text)] opacity-80 outline-none transition focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-border)]"
                          placeholder="e.g., 45"
                        />
                      </label>

                      <label className="block text-sm font-medium text-[var(--text-h)] sm:col-span-2">
                        Fat (g)
                        <Field
                          name="fat"
                          as="input"
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="0.1"
                          className="mt-1 w-full rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm text-[var(--text-h)] placeholder:text-[var(--text)] opacity-80 outline-none transition focus:border-[var(--accent-border)] focus:ring-2 focus:ring-[var(--accent-border)]"
                          placeholder="e.g., 12"
                        />
                      </label>
                    </div>

                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full rounded-xl border border-[var(--accent-border)] bg-[var(--accent-bg)] px-4 py-2 text-sm font-semibold text-[var(--accent)] transition hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-[var(--accent-border)] disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        Add to log
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          resetForm()
                          setError('')
                        }}
                        className="w-full rounded-xl border border-[var(--border)] bg-transparent px-4 py-2 text-sm font-semibold text-[var(--text-h)] transition hover:bg-[var(--social-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-border)]"
                      >
                        Clear form
                      </button>
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </section>

          <section className="lg:col-span-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-[var(--text-h)]">Today&apos;s log</h2>
                  <p className="mt-1 text-sm text-[var(--text)] opacity-80">
                    {entries.length === 0
                      ? 'No foods logged yet.'
                      : `${entries.length} entr${entries.length === 1 ? 'y' : 'ies'}`}
                  </p>
                </div>

                {entries.length > 0 ? (
                  <button
                    type="button"
                    onClick={resetAll}
                    className="rounded-xl border border-[var(--border)] bg-transparent px-3 py-2 text-sm font-semibold text-[var(--text-h)] transition hover:bg-[var(--social-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-border)]"
                  >
                    Reset all
                  </button>
                ) : null}
              </div>

              <div className="mt-4 space-y-3">
                {entries.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--social-bg)] p-4 text-sm text-[var(--text)] opacity-90">
                    Add a food above to see totals update instantly.
                  </div>
                ) : (
                  entries.map((entry) => {
                    const totalCalories = entry.caloriesPerServing * entry.servings
                    const totalProtein = entry.proteinPerServing * entry.servings
                    const totalCarbs = entry.carbsPerServing * entry.servings
                    const totalFat = entry.fatPerServing * entry.servings

                    return (
                      <article
                        key={entry.id}
                        className="group rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 transition-colors hover:border-[var(--accent-border)]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-sm font-semibold text-[var(--text-h)]">{entry.name}</h3>
                            <p className="mt-1 text-xs text-[var(--text)] opacity-80">
                              {entry.servings} serving{entry.servings === 1 ? '' : 's'} · Logged {formatTime(entry.createdAt)}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => deleteEntry(entry.id)}
                            className="rounded-lg border border-[var(--border)] bg-transparent p-2 text-[var(--text-h)] opacity-90 transition hover:bg-[var(--social-bg)] hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-[var(--accent-border)]"
                            aria-label={`Delete ${entry.name}`}
                          >
                            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                              <path
                                d="M6.25 3.75h3.5M5.5 5.25l.5 8h4l.5-8M7.25 7v5M8.75 7v5"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </button>
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--social-bg)] px-2.5 py-1 text-xs">
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                            {formatNumber(totalCalories)} cal
                          </span>
                          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--social-bg)] px-2.5 py-1 text-xs">
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                            {formatNumber(totalProtein)} g protein
                          </span>
                          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--social-bg)] px-2.5 py-1 text-xs">
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                            {formatNumber(totalCarbs)} g carbs
                          </span>
                          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--social-bg)] px-2.5 py-1 text-xs">
                            <span className="inline-block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                            {formatNumber(totalFat)} g fat
                          </span>
                        </div>
                      </article>
                    )
                  })
                )}
              </div>
            </div>

            <div className="mt-4 text-center text-xs text-[var(--text)] opacity-70">
              Your log is saved locally in this browser.
            </div>
          </section>
        </main>
      </div>
    </div>
  )
}
