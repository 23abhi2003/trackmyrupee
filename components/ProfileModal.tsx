"use client";

import { useEffect, useRef, useState } from "react";
import {
  Avatar,
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from "@heroui/react";
import { Camera, Trash2 } from "lucide-react";
import { useStore } from "@/lib/StoreContext";

function resizeImageToDataUrl(file: File, maxSize = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Read failed"));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Image decode failed"));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function ProfileModal({
  isOpen,
  onOpenChange,
  maskedPhone,
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  maskedPhone?: string;
}) {
  const { store, updateProfile } = useStore();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState("");
  const [dp, setDp] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setName(store.profile?.name || "");
      setDp(store.profile?.dp || "");
      setError("");
    }
  }, [isOpen, store.profile?.name, store.profile?.dp]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setDp(dataUrl);
    } catch {
      setError("Could not process that image. Please try another photo.");
    }
    e.target.value = "";
  }

  function handleSave(onClose: () => void): void {
    updateProfile({
      name: name.trim(),
      dp,
    });
    onClose();
  }

  const initial = (name.trim() || maskedPhone || "₹").charAt(0).toUpperCase();

  return (
    <Modal isOpen={isOpen} onOpenChange={onOpenChange} size="md">
      <ModalContent>
        {(onClose) => (
          <>
            <ModalHeader style={{ fontFamily: "var(--font-display)" }}>Profile</ModalHeader>
            <ModalBody className="space-y-4">
              <div className="flex flex-col items-center gap-3">
                <Avatar
                  src={dp || undefined}
                  name={initial}
                  className="w-24 h-24 text-2xl font-bold bg-[#061B68] text-[#FAF7EF] ring-2 ring-[#EB9323]/60"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileChange}
                />
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    color="primary"
                    variant="flat"
                    radius="sm"
                    className="font-semibold text-[#061B68]"
                    startContent={<Camera size={15} />}
                    onPress={() => fileRef.current?.click()}
                  >
                    {dp ? "Change DP" : "Upload DP"}
                  </Button>
                  {dp && (
                    <Button
                      size="sm"
                      color="danger"
                      variant="light"
                      radius="sm"
                      startContent={<Trash2 size={14} />}
                      onPress={() => setDp("")}
                    >
                      Remove
                    </Button>
                  )}
                </div>
              </div>

              <Input
                label="Name"
                placeholder="Enter your name"
                variant="bordered"
                value={name}
                onValueChange={setName}
              />

              <Input
                label="Email"
                variant="bordered"
                isReadOnly
                value={store.profile?.email || "—"}
              />

              <Input
                label="Mobile Number"
                variant="bordered"
                isReadOnly
                value={store.profile?.phone || maskedPhone || "Registered Mobile"}
              />

              {error && <p className="text-xs text-danger">{error}</p>}
            </ModalBody>
            <ModalFooter>
              <Button variant="bordered" radius="sm" onPress={onClose}>
                Cancel
              </Button>
              <Button
                color="primary"
                radius="sm"
                className="font-bold text-[#061B68]"
                onPress={() => handleSave(onClose)}
              >
                Save Profile
              </Button>
            </ModalFooter>
          </>
        )}
      </ModalContent>
    </Modal>
  );
}
