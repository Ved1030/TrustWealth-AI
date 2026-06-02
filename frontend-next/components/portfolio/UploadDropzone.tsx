"use client";

import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, FileText, FileSpreadsheet, X, CheckCircle2, AlertCircle } from "lucide-react";

interface UploadDropzoneProps {
  onFileSelect: (file: File) => void;
  accept?: string;
  disabled?: boolean;
}

const ACCEPTED_TYPES = [".csv", ".xlsx"];

export function UploadDropzone({ onFileSelect, accept = ".csv,.xlsx", disabled }: UploadDropzoneProps) {
  const [dragOver, setDragOver] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && ACCEPTED_TYPES.some((ext) => file.name.endsWith(ext))) {
      setSelectedFile(file);
      onFileSelect(file);
    }
  }, [onFileSelect]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      onFileSelect(file);
    }
  }, [onFileSelect]);

  const clearFile = useCallback(() => {
    setSelectedFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  return (
    <motion.div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
      className={`relative rounded-2xl border-2 border-dashed transition-all duration-200 ${
        dragOver
          ? "border-primary bg-primary/5 shadow-[0_0_30px_rgba(0,229,255,0.08)]"
          : selectedFile
            ? "border-success/30 bg-success/5"
            : "border-border hover:border-primary/30 hover:bg-white/[0.02]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileInput}
        className="hidden"
        disabled={disabled}
      />

      <AnimatePresence mode="wait">
        {selectedFile ? (
          <motion.div
            key="selected"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-4 p-6"
          >
            <div className="w-12 h-12 rounded-xl bg-success/10 border border-success/20 flex items-center justify-center">
              <CheckCircle2 size={24} className="text-success" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{selectedFile.name}</p>
              <p className="text-xs text-muted-foreground">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
            <button
              onClick={clearFile}
              className="w-8 h-8 rounded-lg hover:bg-white/5 text-muted hover:text-danger transition-all flex items-center justify-center"
            >
              <X size={14} />
            </button>
          </motion.div>
        ) : (
          <motion.button
            key="empty"
            type="button"
            onClick={() => inputRef.current?.click()}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="w-full text-left p-8 cursor-pointer"
            disabled={disabled}
          >
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-primary/5 border border-primary/10 flex items-center justify-center mb-4">
                <Upload size={24} className="text-primary" />
              </div>
              <p className="text-sm font-semibold text-foreground mb-1">
                Drop your portfolio file here
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                or click to browse &mdash; CSV or Excel format
              </p>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-border">
                  <FileText size={12} className="text-muted" />
                  <span className="text-[10px] text-muted font-medium">.csv</span>
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-border">
                  <FileSpreadsheet size={12} className="text-muted" />
                  <span className="text-[10px] text-muted font-medium">.xlsx</span>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground mt-3">
                Format: symbol, quantity, avg_price
              </p>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
