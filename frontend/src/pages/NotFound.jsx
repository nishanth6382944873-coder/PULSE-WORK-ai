import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="mx-auto mt-8 max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 text-center shadow-sm">
      <p className="text-sm font-bold uppercase tracking-wider text-indigo-600">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Page Not Found</h1>
      <p className="mt-2 text-sm text-slate-600">
        Sorry, the page you are looking for does not exist.
      </p>
      <Link
        to="/home"
        className="mt-6 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
      >
        Back to Home
      </Link>
    </div>
  );
}

export default NotFound;
