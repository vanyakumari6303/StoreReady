"use client";

import React, { useState } from "react";
import { saveCRMProfile, updateTags, appendActivity } from "@/lib/crm/client-storage";
import { LoyaltyProfile } from "@/lib/crm/types";
import { Plus, X, MessageSquare, Tag, FileText } from "lucide-react";

interface Props {
  profile: LoyaltyProfile;
  onUpdate: () => void;
}

export default function CustomerNotes({ profile, onUpdate }: Props) {
  const [noteText, setNoteText] = useState(profile.notes || "");
  const [newTag, setNewTag] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSaveNotes = () => {
    setIsSaving(true);
    try {
      const updatedProfile = { ...profile, notes: noteText };
      saveCRMProfile(updatedProfile.customerId, updatedProfile);
      
      appendActivity(updatedProfile.customerId, "NOTE_ADDED", {
        notesPreview: noteText.slice(0, 60),
      });

      onUpdate();
      alert("Notes updated successfully!");
    } catch (e) {
      alert("Notes update error.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const tag = newTag.trim().toLowerCase();
    if (!tag) return;
    if (profile.tags.includes(tag)) {
      setNewTag("");
      return;
    }

    const updated = [...profile.tags, tag];
    updateTags(profile.customerId, updated);
    setNewTag("");
    onUpdate();
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const updated = profile.tags.filter((t) => t !== tagToRemove);
    updateTags(profile.customerId, updated);
    onUpdate();
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-semibold text-zinc-650 dark:text-zinc-350 leading-relaxed">
      {/* Customer Notes Card */}
      <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4">
        <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
          <FileText className="w-4 h-4 text-[#8CC0EB]" /> Customer Notes & Preferences
        </h4>
        <p className="text-[10px] text-zinc-400 font-bold">
          Record delivery directions, contact schedules, preferred communication methods, or retail insights.
        </p>

        <div className="space-y-3">
          <textarea
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Type preferences (e.g. prefers Whatsapp support, buys groceries on Friday, requested GST invoices)..."
            rows={5}
            className="w-full p-3 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-medium focus:outline-none resize-none"
          />

          <button
            onClick={handleSaveNotes}
            disabled={isSaving}
            className="w-full py-2.5 bg-zinc-950 dark:bg-zinc-800 text-white rounded-xl font-bold flex items-center justify-center gap-1.5 hover:bg-zinc-900 transition-all shadow-lg shadow-zinc-950/15"
          >
            <MessageSquare className="w-4 h-4" /> Save Preferences
          </button>
        </div>
      </div>

      {/* Customer Tags Card */}
      <div className="p-5 border rounded-2xl bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 shadow-xs space-y-4 flex flex-col justify-between">
        <div className="space-y-4">
          <h4 className="text-xs font-black text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
            <Tag className="w-4 h-4 text-emerald-500" /> Segmentation Tags
          </h4>
          <p className="text-[10px] text-zinc-400 font-bold">
            Apply flexible tags to help categorize customers in promotional campaigns (e.g. VIP, Wholesale, Grocery Shopper).
          </p>

          {/* Tags view block */}
          <div className="flex flex-wrap gap-1.5 min-h-[50px] items-center p-2.5 rounded-xl border border-zinc-150 dark:border-zinc-850 bg-zinc-50 dark:bg-zinc-950/20">
            {profile.tags.length === 0 ? (
              <span className="text-[10px] text-zinc-400 font-medium italic">No segmentation tags applied</span>
            ) : (
              profile.tags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400 text-[10px] font-black uppercase tracking-wider border border-emerald-150 dark:border-emerald-900/30"
                >
                  {tag}
                  <button
                    onClick={() => handleRemoveTag(tag)}
                    className="hover:text-rose-500 rounded-full p-0.5"
                    title="Remove Tag"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Input to add tag */}
        <form onSubmit={handleAddTag} className="flex gap-2 text-xs font-bold pt-4">
          <input
            type="text"
            placeholder="Type tag (e.g. wholesale)..."
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            className="flex-1 px-3 py-2 border rounded-xl bg-zinc-50 dark:bg-zinc-950/20 text-xs font-bold focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-zinc-950 dark:bg-zinc-800 text-white rounded-xl font-bold flex items-center gap-1 transition-all"
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>
      </div>
    </div>
  );
}
