import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { employeesApi } from "../services/api";

function EmployeeDetail() {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [todos, setTodos] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([employeesApi.getById(id), employeesApi.getTodos(id)])
      .then(([userRes, todosRes]) => {
        if (!active) return;
        setEmployee(userRes.data || null);
        setTodos(Array.isArray(todosRes.data) ? todosRes.data : []);
        setError("");
      })
      .catch(() => {
        if (active) setError("Could not load employee profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  function toggleTodo(todoId) {
    setTodos((prev) =>
      prev.map((t) => (t.id === todoId ? { ...t, completed: !t.completed } : t))
    );
  }

  function handleAddTask(e) {
    e.preventDefault();
    const title = newTask.trim();
    if (!title) return;
    setTodos((prev) => [{ id: Date.now(), title, completed: false }, ...prev]);
    setNewTask("");
  }

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
        Loading employee profile...
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="mx-auto max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Employee Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">{error || "Invalid employee ID."}</p>
        <Link
          to="/employees"
          className="mt-5 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Employees
        </Link>
      </div>
    );
  }

  const completed = todos.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      <Link
        to="/employees"
        className="inline-flex items-center text-sm font-semibold text-indigo-600 hover:underline"
      >
        ← Back to Employees
      </Link>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{employee.name}</h1>
            <p className="text-sm text-slate-500">
              @{employee.username} · {employee.company?.name}
            </p>
          </div>
          {employee.company?.catchPhrase && (
            <span className="rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700">
              “{employee.company.catchPhrase}”
            </span>
          )}
        </div>

        <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">Email</dt>
            <dd className="mt-1 font-medium text-slate-800">{employee.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">Phone</dt>
            <dd className="mt-1 font-medium text-slate-800">{employee.phone}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">Website</dt>
            <dd className="mt-1 font-medium text-slate-800">{employee.website}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-slate-400">Location</dt>
            <dd className="mt-1 font-medium text-slate-800">
              {[employee.address?.street, employee.address?.city]
                .filter(Boolean)
                .join(", ")}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Tasks</h2>
            <p className="text-xs text-slate-500">
              {completed} of {todos.length} completed
            </p>
          </div>

          <form onSubmit={handleAddTask} className="flex gap-2">
            <input
              type="text"
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="Add task..."
              aria-label="Add task"
              className="rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-1.5 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700 cursor-pointer"
            >
              Add
            </button>
          </form>
        </div>

        <ul className="mt-4 divide-y divide-slate-100">
          {todos.map((todo) => (
            <li key={todo.id} className="flex items-center gap-3 py-2.5">
              <input
                id={`emp-todo-${todo.id}`}
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleTodo(todo.id)}
                className="h-4 w-4 rounded accent-indigo-600 cursor-pointer"
              />
              <label
                htmlFor={`emp-todo-${todo.id}`}
                className={`flex-1 text-sm cursor-pointer ${
                  todo.completed ? "text-slate-400 line-through" : "text-slate-800"
                }`}
              >
                {todo.title}
              </label>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export default EmployeeDetail;
