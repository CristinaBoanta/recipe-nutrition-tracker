---
name: delete-item-guide
overview: A beginner-friendly, numbered walkthrough teaching how to add a DELETE endpoint to the FastAPI backend and wire it up to the React frontend, tailored to this codebase.
todos: []
isProject: false
---


# Guide: Deleting an Item From the Database

This is a learning guide, not a list of mechanical edits. Each step explains the *why* before the *what*, so you build the mental model along with the code.

## The big picture first

Your app has two halves that talk to each other:

```mermaid
flowchart LR
    UI["React UI<br/>App.tsx"] -->|"fetch DELETE"| API["api.ts helper"]
    API -->|"HTTP request"| Server["FastAPI<br/>main.py"]
    Server -->|"SQLAlchemy"| DB[("Database<br/>items table")]
```

To delete an item, every layer in that chain needs to know how. We'll work **from the database outward**, because the frontend can only call something that already exists on the backend.

There are four "thinking moves" you'll repeat any time you add a new feature like this:

1. Decide what the URL should look like (the *contract*).
2. Implement the backend route.
3. Expose it in the frontend's API helper.
4. Trigger it from the UI and update the visible state.

---

## Step 1 — Decide on the URL (the REST contract)

REST is a convention where the **HTTP method** (`GET`, `POST`, `DELETE`, ...) describes the *verb* and the **URL** describes the *thing*.

Your existing routes follow this pattern:

- `GET /items` → "give me all items"
- `POST /items` → "make a new item"

For deleting one specific item, the convention is:

- `DELETE /items/{id}` → "delete the item with this id"

The `{id}` is called a **path parameter** — a slot in the URL that holds a value. Each row in your `items` table already has an `id` column (see [backend/models.py](backend/models.py) line 8: `id = Column(Integer, primary_key=True, index=True)`), so we have a unique handle for every item.

**Why an id and not, say, a name?** Two items could have the same name ("egg"), but ids are guaranteed unique. Always identify a row by its primary key.

---

## Step 2 — Add the DELETE route in `main.py`

Open [backend/main.py](backend/main.py). Right after the `POST /items` route, you'll add a new function.

Before writing it, think through what it must do, in order:

1. Receive the `id` from the URL.
2. Look up the item in the database.
3. If it doesn't exist, return a 404 error (don't silently succeed — that's a lie).
4. If it does exist, delete it and commit the change.
5. Return a small confirmation so the frontend knows it worked.

Now translate each bullet to code. Add this:

```python
from fastapi import FastAPI, Depends, HTTPException

@app.delete("/items/{item_id}")
def delete_item(item_id: int, db: Session = Depends(get_db)):
    item = db.query(models.Item).filter(models.Item.id == item_id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Item not found")
    db.delete(item)
    db.commit()
    return {"ok": True, "id": item_id}
```

Notice a few things, because each is a teachable pattern:

- `@app.delete(...)` mirrors `@app.get` and `@app.post` — same idea, different verb.
- `{item_id}` in the URL matches the `item_id: int` parameter name. FastAPI does this wiring automatically.
- `db: Session = Depends(get_db)` is the same dependency injection your other routes use. It gives you a database session that auto-closes (see [backend/database.py](backend/database.py) lines 15–20).
- `db.query(models.Item).filter(...).first()` is the SQLAlchemy way of saying `SELECT * FROM items WHERE id = ? LIMIT 1`.
- `db.delete(item)` only stages the deletion in memory. `db.commit()` is what actually writes it to the database. This two-step is intentional: it lets you do multiple changes and commit them atomically.
- Don't forget to add `HTTPException` to the `from fastapi import ...` line at the top.

**Sanity check before moving on:** With `uvicorn main:app --reload` already running (I can see it in your terminal), visit `http://localhost:8000/docs`. FastAPI auto-generates an interactive UI. You should see a red `DELETE /items/{item_id}` row. Click it, hit "Try it out", type an id, execute. If it returns `{"ok": true, ...}`, the backend is done.

---

## Step 3 — Teach the frontend that items have an `id`

Open [frontend/src/api.ts](frontend/src/api.ts). Look at the `Item` type on lines 22–27:

```22:27:frontend/src/api.ts
export type Item = {
  name: string;
  quantity: string;
  calories: string;
  protein: string;
};
```

The backend always sends back an `id` with each item (it's a column on the table), but your TypeScript type doesn't know about it. To delete an item, the UI *must* know its id — that's the only handle the backend understands.

Add `id` to the type:

```ts
export type Item = {
  id: number;
  name: string;
  quantity: string;
  calories: string;
  protein: string;
};
```

This is a common pattern to internalize: **the shape on the wire and the shape in your types must match**. If you ever see "undefined" in the UI, this is the first place to check.

---

## Step 4 — Add `deleteItem` to the `api` object

Still in [frontend/src/api.ts](frontend/src/api.ts), look at how `createItem` is built (lines 32–36): it calls the shared `request` helper with a method and body. We'll do the same for delete, but DELETE has no body — just a URL with the id baked in.

Add a new method inside the `api` object:

```ts
deleteItem: (id: number): Promise<{ ok: boolean; id: number }> =>
  request(`/items/${id}`, { method: "DELETE" }),
```

Things worth noticing:

- The URL is built with a template literal: `` `/items/${id}` `` — this is how you fill in the path parameter you designed in Step 1.
- The return type matches what the backend sends back (`{"ok": True, "id": item_id}`). Keeping types in sync with the server is how you catch bugs before they reach the browser.
- We reuse the `request` helper, so you automatically get the same error handling as the other calls (lines 15–17 of `api.ts`).

---

## Step 5 — Add a Delete button to the UI

Open [frontend/src/App.tsx](frontend/src/App.tsx). The list is rendered between lines 65–86. Each `<li>` represents one item.

Before writing code, think through the UX flow:

1. User clicks "Delete" on a row.
2. We call `api.deleteItem(entry.id)`.
3. When that resolves successfully, we remove that item from the `items` state so the UI updates instantly.

That last point is important: **the backend deletion and the frontend display are two separate things**. React doesn't re-fetch automatically; you must update local state.

Add a handler function inside the `App` component (above the `return`):

```tsx
const handleDelete = async (id: number) => {
  await api.deleteItem(id);
  setItems((prev) => prev.filter((item) => item.id !== id));
};
```

Then inside the `<li>` (around line 71), add a button. A minimal addition:

```tsx
<button onClick={() => handleDelete(entry.id)}>Delete</button>
```

Place it wherever you want it in the row. Style it with Tailwind classes to match the rest of the UI if you like.

---

## Step 6 — Fix the React `key` while you're here

Look at line 72 of [frontend/src/App.tsx](frontend/src/App.tsx):

```tsx
key={i}
```

That's using the array index as the key. It works when you only *append*, but the moment you start *deleting*, React can get confused about which DOM node corresponds to which item, leading to subtle bugs (wrong row animating away, stale form state, etc.).

Now that every item has a real `id`, switch to:

```tsx
key={entry.id}
```

Rule of thumb to internalize: **whenever a list can change (delete, reorder, insert in the middle), use a stable unique id as the key, never the index.**

---

## Step 7 — Try it end to end

1. Make sure `uvicorn main:app --reload` is still running.
2. Make sure your frontend dev server is running too.
3. Open the app, add a new item, then click Delete.
4. Refresh the page. If the item stays gone, the database write succeeded. If it comes back, your frontend filtered the state but the DELETE call didn't actually reach the server — open the browser DevTools "Network" tab to see the request and its response.

---

## The pattern you just learned

You'll use this same four-layer rhythm for every new feature:

1. **Design the URL + method** (the contract).
2. **Backend route**: receive params → query DB → handle "not found" → mutate → commit → return JSON.
3. **Frontend API helper**: add a typed function that calls that URL.
4. **UI**: trigger the call, then update local state to reflect the change.

If you want to add "edit an item" next, it'll be `PUT /items/{id}` and the exact same four steps.
