import { useEffect, useMemo, useRef, useState } from "react";
import { API_BASE_URL, uploadApi } from "../services/api";
import { useAuth } from "../context/authState";
import { useSocket } from "../context/socketState";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];
const MAX_SIZE_BYTES = 2 * 1024 * 1024;

function formatBytes(bytes) {
  if (!bytes) return "0 KB";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileUrl(file) {
  const raw = file.url || file.path || "";
  if (raw.startsWith("/uploads/")) {
    return `${API_BASE_URL}${raw}`;
  }
  return raw;
}

function Upload() {
  const { user: currentUser } = useAuth();
  const { activities } = useSocket();
  const latestActivity = activities[0] || null;
  const isAdmin = currentUser?.role === "admin";
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [typeFilter, setTypeFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [lightboxFile, setLightboxFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    uploadApi
      .list()
      .then((res) => {
        setFiles(Array.isArray(res.data?.data) ? res.data.data : []);
        setError("");
      })
      .catch(() => {
        setError("Could not connect to server (make sure backend is running on port 5000).");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    if (latestActivity?.action?.startsWith("file_")) {
      uploadApi
        .list()
        .then((res) => {
          if (Array.isArray(res.data?.data)) {
            setFiles(res.data.data);
          }
        })
        .catch(() => {});
    }
  }, [latestActivity]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function loadFiles() {
    setLoading(true);
    setError("");
    uploadApi
      .list()
      .then((res) => {
        setFiles(Array.isArray(res.data?.data) ? res.data.data : []);
      })
      .catch(() => {
        setError("Could not connect to server (make sure backend is running on port 5000).");
      })
      .finally(() => {
        setLoading(false);
      });
  }

  function applySelectedFile(file) {
    setMessage("");
    setError("");
    setProgress(0);

    if (!file) {
      setSelectedFile(null);
      setPreviewUrl("");
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Only JPG, JPEG, PNG, and PDF files are allowed.");
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError("File exceeds the 2 MB limit.");
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(file.type.startsWith("image/") ? URL.createObjectURL(file) : "");
  }

  function handleDrop(e) {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) applySelectedFile(dropped);
  }

  function handleUploadSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!selectedFile) {
      setError("Please select or drop an image or PDF file first.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);

    setUploading(true);
    setProgress(0);

    uploadApi
      .uploadFile(formData, setProgress)
      .then((res) => {
        if (res.data?.file) {
          setFiles((prev) => [res.data.file, ...prev]);
        }
        setSelectedFile(null);
        setPreviewUrl("");
        setProgress(0);
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        setMessage("Uploaded to Cloudinary successfully!");
      })
      .catch((err) => {
        setError(err.response?.data?.message || "Failed to upload file.");
      })
      .finally(() => {
        setUploading(false);
      });
  }

  function handleCopyUrl(file) {
    const url = getFileUrl(file);
    if (!url || !navigator.clipboard) return;
    navigator.clipboard.writeText(url).then(() => {
      setCopiedId(file._id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  }

  function handleDelete(id) {
    setMessage("");
    setError("");
    uploadApi
      .remove(id)
      .then(() => {
        setFiles((prev) => prev.filter((item) => item._id !== id));
        setConfirmDeleteId(null);
        if (lightboxFile?._id === id) setLightboxFile(null);
      })
      .catch(() => {
        setError("Failed to delete file.");
      });
  }

  const filteredFiles = useMemo(() => {
    const query = search.trim().toLowerCase();
    return files.filter((file) => {
      const isImage = file.mimetype?.startsWith("image/");
      const matchType =
        typeFilter === "all" ||
        (typeFilter === "images" && isImage) ||
        (typeFilter === "pdfs" && !isImage);
      const matchQuery =
        !query || (file.originalName || "").toLowerCase().includes(query);
      return matchType && matchQuery;
    });
  }, [files, typeFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Media Library
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Drag and drop JPG, PNG, or PDF files (max 2 MB) to Cloudinary.
          </p>
        </div>
        <button
          type="button"
          onClick={loadFiles}
          disabled={loading}
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      <form
        onSubmit={handleUploadSubmit}
        className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm"
      >
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
            isDragging
              ? "border-indigo-500 bg-indigo-50/70"
              : "border-slate-300 bg-slate-50/70 hover:border-indigo-400"
          }`}
        >
          <p className="text-sm font-semibold text-slate-700">
            {selectedFile ? selectedFile.name : "Drag & drop a file here, or click to browse"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {selectedFile
              ? `File size: ${formatBytes(selectedFile.size)}`
              : "Supports JPG, JPEG, PNG, PDF up to 2 MB"}
          </p>
          <input
            ref={fileInputRef}
            id="upload-file"
            type="file"
            accept=".jpg,.jpeg,.png,.pdf"
            onChange={(e) => applySelectedFile(e.target.files?.[0] || null)}
            className="mx-auto mt-3 block text-xs text-slate-600 file:mr-3 file:rounded-xl file:border-0 file:bg-indigo-600 file:px-3.5 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-indigo-700 cursor-pointer"
          />
        </div>

        {previewUrl && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Preview
            </p>
            <img
              src={previewUrl}
              alt="Selected preview"
              className="mx-auto max-h-52 rounded-lg object-contain"
            />
          </div>
        )}

        {uploading && (
          <div className="space-y-1">
            <div className="flex justify-between text-xs font-medium text-slate-600">
              <span>Uploading to Cloudinary...</span>
              <span>{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full bg-indigo-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}
        {message && (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm text-emerald-700">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={uploading}
          className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-500/25 transition hover:opacity-95 disabled:opacity-50 cursor-pointer"
        >
          {uploading ? "Uploading..." : "Upload File"}
        </button>
      </form>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "all", label: `All (${files.length})` },
            {
              id: "images",
              label: `Images (${files.filter((f) => f.mimetype?.startsWith("image/")).length})`,
            },
            {
              id: "pdfs",
              label: `PDFs (${files.filter((f) => !f.mimetype?.startsWith("image/")).length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                typeFilter === tab.id
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search filename..."
          aria-label="Search uploaded files"
          className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:w-64"
        />
      </div>

      {loading && files.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500">
          Loading media...
        </div>
      ) : filteredFiles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          No matching files found.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {filteredFiles.map((file) => {
            const fileUrl = getFileUrl(file);
            const isImage = file.mimetype?.startsWith("image/");
            return (
              <div
                key={file._id}
                className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                <div>
                  <div className="overflow-hidden rounded-xl bg-slate-100">
                    {isImage ? (
                      <button
                        type="button"
                        onClick={() => setLightboxFile(file)}
                        className="block w-full cursor-pointer"
                      >
                        <img
                          src={fileUrl}
                          alt={file.originalName}
                          className="h-44 w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      </button>
                    ) : (
                      <div className="flex h-44 w-full items-center justify-center bg-indigo-50 text-sm font-semibold text-indigo-700">
                        PDF Document
                      </div>
                    )}
                  </div>
                  <p className="mt-3 truncate text-sm font-semibold text-slate-900">
                    {file.originalName}
                  </p>
                  <span className="mt-1 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    {formatBytes(file.size)}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                  <div className="flex items-center gap-1.5">
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-50"
                    >
                      Open
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(file)}
                      className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 cursor-pointer"
                    >
                      {copiedId === file._id ? "Copied!" : "Copy URL"}
                    </button>
                  </div>

                  {isAdmin &&
                    (confirmDeleteId === file._id ? (
                      <span className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDelete(file._id)}
                          className="rounded-lg bg-rose-600 px-2 py-1 text-xs font-semibold text-white cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg px-1.5 py-1 text-xs text-slate-500 hover:bg-slate-100 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(file._id)}
                        className="rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 cursor-pointer"
                      >
                        Delete
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {lightboxFile && (
        <div
          onClick={() => setLightboxFile(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl rounded-2xl bg-white p-4 shadow-xl"
          >
            <img
              src={getFileUrl(lightboxFile)}
              alt={lightboxFile.originalName}
              className="max-h-[75vh] w-full rounded-xl object-contain"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="truncate text-sm font-semibold text-slate-900">
                {lightboxFile.originalName}
              </p>
              <button
                type="button"
                onClick={() => setLightboxFile(null)}
                className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Upload;
