import { useState, useEffect } from 'react';
import { Field, Form, Formik } from 'formik';

export default function App() {
  const [entries, setEntries] = useState<
    { name: string; quantity: string; calories: string; protein: string }[]
  >([]);

  const [items, setItems] = useState([]);

  // Get all items
useEffect(() => {
  fetch("http://localhost:8000/items")
    .then(res => res.json())
    .then(data => setItems(data));
}, []);

  return (
    <div className="min-h-screen bg-(--bg) text-(--text) p-8">
      <h1 className="text-2xl font-semibold text-(--text-h) mb-6">Food Log</h1>

      <div>{items}</div>

      <Formik
        initialValues={{ name: '', quantity: '', calories: '', protein: '' }}
        onSubmit={(values, actions) => {
          if (values.name.trim()) {
            setEntries((prev) => [
              {
                name: values.name.trim(),
                quantity: values.quantity.trim(),
                calories: values.calories.trim(),
                protein: values.protein.trim(),
              },
              ...prev,
            ]);
            actions.resetForm();
          }
        }}
      >
        <Form className="flex gap-2 mb-6 flex-wrap">
          <Field
            name="name"
            placeholder="Food name"
            className="rounded-xl border border-(--border) bg-transparent px-3 py-2 text-sm text-(--text-h) outline-none focus:border-(--accent-border)"
          />
          <Field
            name="quantity"
            placeholder="Quantity (grams)"
            className="rounded-xl border border-(--border) bg-transparent px-3 py-2 text-sm text-(--text-h) outline-none focus:border-(--accent-border)"
          />
          <Field
            name="calories"
            placeholder="Calories (per 100 grams)"
            className="rounded-xl border border-(--border) bg-transparent px-3 py-2 text-sm text-(--text-h) outline-none focus:border-(--accent-border)"
          />
          <Field
            name="protein"
            placeholder="Protein (per 100 grams)"
            className="rounded-xl border border-(--border) bg-transparent px-3 py-2 text-sm text-(--text-h) outline-none focus:border-(--accent-border)"
          />
          <button
            type="submit"
            className="rounded-xl border border-(--accent-border) bg-(--accent-bg) px-4 py-2 text-sm font-semibold text-(--accent)"
          >
            Add
          </button>
        </Form>
      </Formik>

      <ul className="space-y-2">
        {entries.map((entry, i) => {
          const totalCalories =
            Number(entry.calories) * (Number(entry.quantity) / 100);
          const totalProtein = Number(entry.quantity) * Number(Number(entry.protein) / 100);
          console.log('totalProtein: ', totalProtein);
          return (
            <li
              key={i}
              className="text-sm text-(--text-h) border border-(--border) rounded-xl px-4 py-2 flex justify-between"
            >
              <div>{`${entry.quantity}g ${entry.name}`}</div>
              <div className="flex flex-col">
                <div className="flex gap-2">
                  <div>{totalCalories} calories</div> <div> | </div>{' '}
                  <div>{totalProtein}g protein</div>
                </div>
                <div>{`(${entry.calories} calories per 100g)`}</div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
