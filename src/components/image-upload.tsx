"use client";

import { useRef, useState, DragEvent } from "react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Upload, X, Loader2 } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";

interface ImageUploadProps {
  bucket: string;
  existingImages?: { id?: string; url: string; path: string }[];
  onImagesChange: (images: { url: string; path: string }[]) => void;
  maxImages?: number;
}

export function ImageUpload({
  bucket,
  existingImages = [],
  onImagesChange,
  maxImages = 10,
}: ImageUploadProps) {
  const [images, setImages] = useState(existingImages);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const uploadFiles = async (files: File[]) => {
    if (images.length + files.length > maxImages) return;
    setUploading(true);
    const uploaded: { url: string; path: string }[] = [];
    for (const file of files) {
      const ext = file.name.split(".").pop();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error } = await supabase.storage.from(bucket).upload(path, file);
      if (!error) {
        const { data } = supabase.storage.from(bucket).getPublicUrl(path);
        uploaded.push({ url: data.publicUrl, path });
      }
    }
    const next = [...images, ...uploaded];
    setImages(next);
    onImagesChange(next);
    setUploading(false);
  };

  const removeImage = async (index: number) => {
    const img = images[index];
    await supabase.storage.from(bucket).remove([img.path]);
    const next = images.filter((_, i) => i !== index);
    setImages(next);
    onImagesChange(next);
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files).filter((f) =>
      f.type.startsWith("image/")
    );
    if (files.length) uploadFiles(files);
  };

  return (
    <div className="space-y-3">
      {images.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {images.map((img, i) => (
            <div key={img.path} className="relative aspect-square rounded-md overflow-hidden group border border-border">
              <Image src={img.url} alt="" fill className="object-cover" />
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}
      {images.length < maxImages && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "border-2 border-dashed rounded-md p-6 flex flex-col items-center gap-2 cursor-pointer transition-colors",
            dragging ? "border-primary bg-accent" : "border-border hover:border-primary/50"
          )}
        >
          {uploading ? (
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          ) : (
            <Upload className="w-5 h-5 text-muted-foreground" />
          )}
          <p className="text-sm text-muted-foreground">
            {uploading ? "업로드 중..." : "이미지를 드래그하거나 클릭하여 업로드"}
          </p>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              if (files.length) uploadFiles(files);
            }}
          />
        </div>
      )}
      {images.length === 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          className="w-full"
        >
          <Upload className="w-4 h-4 mr-2" />
          이미지 추가
        </Button>
      )}
    </div>
  );
}
