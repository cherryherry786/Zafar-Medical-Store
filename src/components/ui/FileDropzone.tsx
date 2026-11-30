import { useRef, useState } from "react";
import { validatePrescriptionFiles } from "../../lib/validators";

interface FileDropzoneProps {
  files: File[];
  onChange: (files: File[]) => void;
  error?: string;
}

export function FileDropzone({ files, onChange, error }: FileDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSelect = (incoming: FileList | null) => {
    if (!incoming) return;
    const next = [...files, ...Array.from(incoming)];
    const err = validatePrescriptionFiles(next);
    if (err) {
      setLocalError(err);
      return;
    }
    setLocalError(null);
    onChange(next);
  };

  const removeAt = (idx: number) => {
    setLocalError(null);
    onChange(files.filter((_, i) => i !== idx));
  };

  const shownError = error || localError;

  return (
    <div className="flex flex-col gap-3">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleSelect(e.dataTransfer.files);
        }}
        className={`rounded-[12px] border-2 border-dashed p-6 text-center transition-colors cursor-pointer ${
          shownError
            ? "border-[#D64545] bg-[#FDECEC]/40"
            : "border-[#D8E5DE] bg-[#F6F9F7] hover:border-[#12805C] hover:bg-[#E6F4EE]/50"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,application/pdf"
          className="hidden"
          onChange={(e) => {
            handleSelect(e.target.files);
            e.target.value = "";
          }}
        />
        <span className="material-symbols-outlined text-[32px] text-[#12805C] mb-2">
          upload_file
        </span>
        <p className="text-sm font-semibold text-[#14261F]">
          Click or drop prescription files here
        </p>
        <p className="text-xs text-[#5E7068] mt-1">
          JPEG, PNG, or PDF — up to 5 files, max 10 MB each
        </p>
      </div>

      {shownError && (
        <p className="text-xs font-medium text-[#D64545]">{shownError}</p>
      )}

      {files.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {files.map((file, idx) => (
            <li
              key={`${file.name}-${idx}`}
              className="flex items-center justify-between gap-3 rounded-[10px] border border-[#D8E5DE] bg-white px-3 py-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="material-symbols-outlined text-[20px] text-[#12805C] shrink-0">
                  {file.type === "application/pdf" ? "picture_as_pdf" : "image"}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[#14261F] truncate">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-[#5E7068] tabular-nums">
                    {(file.size / 1024).toFixed(0)} KB
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeAt(idx)}
                aria-label={`Remove ${file.name}`}
                className="h-8 w-8 rounded-[8px] flex items-center justify-center text-[#5E7068] hover:bg-[#FDECEC] hover:text-[#D64545] shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
